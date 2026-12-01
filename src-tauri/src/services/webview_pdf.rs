use std::path::Path;
use tauri::WebviewWindow;

#[cfg(windows)]
mod windows_pdf {
    use super::*;
    use base64::{engine::general_purpose::STANDARD, Engine as _};
    use serde::Deserialize;
    use serde_json::{json, Value};
    use std::fs::{self, OpenOptions};
    use std::io::Write;
    use std::os::windows::ffi::OsStrExt;
    use std::path::PathBuf;
    use std::time::Duration;
    use uuid::Uuid;
    use webview2_com::CallDevToolsProtocolMethodCompletedHandler;
    use webview2_com::Microsoft::Web::WebView2::Win32::ICoreWebView2;
    use windows_core::PCWSTR;
    use windows_sys::Win32::Storage::FileSystem::{
        MoveFileExW, MOVEFILE_REPLACE_EXISTING, MOVEFILE_WRITE_THROUGH,
    };

    const PRINT_TIMEOUT: Duration = Duration::from_secs(120);
    const READ_TIMEOUT: Duration = Duration::from_secs(30);
    const CHUNK_SIZE: usize = 1024 * 1024;

    #[derive(Deserialize)]
    #[serde(rename_all = "camelCase")]
    struct StreamChunk {
        data: String,
        #[serde(default)]
        base64_encoded: bool,
        eof: bool,
    }

    fn print_options(page_size: &str) -> Value {
        let (paper_width, paper_height) = if page_size.eq_ignore_ascii_case("us-letter") {
            (8.5, 11.0)
        } else {
            (8.27, 11.69)
        };
        json!({
            "paperWidth": paper_width,
            "paperHeight": paper_height,
            "marginTop": 0.65,
            "marginBottom": 0.65,
            "marginLeft": 0.65,
            "marginRight": 0.65,
            "displayHeaderFooter": false,
            "printBackground": true,
            "generateDocumentOutline": true,
            "transferMode": "ReturnAsStream",
        })
    }

    async fn call_cdp(
        window: &WebviewWindow,
        method: &'static str,
        params: Value,
        timeout: Duration,
    ) -> Result<Value, String> {
        let method_wide: Vec<u16> = method.encode_utf16().chain(Some(0)).collect();
        let params_wide: Vec<u16> = params.to_string().encode_utf16().chain(Some(0)).collect();
        let (tx, mut rx) = tokio::sync::mpsc::unbounded_channel::<Result<String, String>>();

        window
            .with_webview(move |webview| {
                let result = (|| -> Result<(), String> {
                    let core: ICoreWebView2 = unsafe { webview.controller().CoreWebView2() }
                        .map_err(|err| err.to_string())?;
                    let completed_tx = tx.clone();
                    let handler = CallDevToolsProtocolMethodCompletedHandler::create(Box::new(
                        move |status, response| {
                            let result = status
                                .map_err(|err| err.to_string())
                                .map(|_| response.to_string());
                            let _ = completed_tx.send(result);
                            Ok(())
                        },
                    ));
                    unsafe {
                        core.CallDevToolsProtocolMethod(
                            PCWSTR(method_wide.as_ptr()),
                            PCWSTR(params_wide.as_ptr()),
                            &handler,
                        )
                    }
                    .map_err(|err| err.to_string())
                })();
                if let Err(error) = result {
                    let _ = tx.send(Err(error));
                }
            })
            .map_err(|err| err.to_string())?;

        let response = tokio::time::timeout(timeout, rx.recv())
            .await
            .map_err(|_| format!("Timed out while calling {method}"))?
            .ok_or_else(|| format!("WebView2 interrupted {method}"))??;
        let value: Value = serde_json::from_str(&response)
            .map_err(|err| format!("Invalid {method} response: {err}"))?;
        if let Some(error) = value.get("error") {
            return Err(format!("{method} failed: {error}"));
        }
        Ok(value)
    }

    fn temp_path(path: &Path) -> Result<PathBuf, String> {
        let file_name = path
            .file_name()
            .ok_or_else(|| "PDF path must name a file".to_string())?;
        let mut temp_name = file_name.to_os_string();
        temp_name.push(format!(".{}.tmp", Uuid::new_v4()));
        Ok(path.with_file_name(temp_name))
    }

    fn replace_pdf(temp: &Path, destination: &Path) -> Result<(), String> {
        let source_wide: Vec<u16> = temp.as_os_str().encode_wide().chain(Some(0)).collect();
        let destination_wide: Vec<u16> = destination
            .as_os_str()
            .encode_wide()
            .chain(Some(0))
            .collect();
        let success = unsafe {
            MoveFileExW(
                source_wide.as_ptr(),
                destination_wide.as_ptr(),
                MOVEFILE_REPLACE_EXISTING | MOVEFILE_WRITE_THROUGH,
            )
        };
        if success == 0 {
            Err(format!(
                "Could not save the PDF: {}",
                std::io::Error::last_os_error()
            ))
        } else {
            Ok(())
        }
    }

    pub async fn export_rendered_page(
        window: WebviewWindow,
        path: &Path,
        page_size: &str,
    ) -> Result<(), String> {
        if !path.is_absolute() {
            return Err("PDF path must be absolute".into());
        }

        let temp = temp_path(path)?;
        // WebView2 PrintToPdf does not expose PDF outlines. Chromium's protocol
        // command builds them from the rendered h1-h6 headings.
        let result = call_cdp(
            &window,
            "Page.printToPDF",
            print_options(page_size),
            PRINT_TIMEOUT,
        )
        .await?;
        let stream = result
            .get("stream")
            .and_then(Value::as_str)
            .ok_or_else(|| "WebView2 did not return a PDF stream".to_string())?
            .to_owned();
        let write_result = async {
            let mut file = OpenOptions::new()
                .write(true)
                .create_new(true)
                .open(&temp)
                .map_err(|err| err.to_string())?;
            loop {
                let response = call_cdp(
                    &window,
                    "IO.read",
                    json!({ "handle": stream, "size": CHUNK_SIZE }),
                    READ_TIMEOUT,
                )
                .await?;
                let chunk: StreamChunk = serde_json::from_value(response)
                    .map_err(|err| format!("Invalid PDF stream response: {err}"))?;
                if chunk.data.is_empty() {
                    if chunk.eof {
                        break;
                    }
                    return Err("WebView2 returned an empty PDF stream chunk".into());
                }
                if !chunk.base64_encoded {
                    return Err("WebView2 returned an unencoded PDF stream".into());
                }
                let bytes = STANDARD
                    .decode(chunk.data)
                    .map_err(|err| format!("Invalid PDF stream data: {err}"))?;
                file.write_all(&bytes).map_err(|err| err.to_string())?;
                if chunk.eof {
                    break;
                }
            }
            file.sync_all().map_err(|err| err.to_string())?;
            drop(file);
            replace_pdf(&temp, path)
        }
        .await;

        let _ = call_cdp(
            &window,
            "IO.close",
            json!({ "handle": stream }),
            READ_TIMEOUT,
        )
        .await;
        if write_result.is_err() {
            let _ = fs::remove_file(&temp);
        }
        write_result
    }

    #[cfg(test)]
    mod tests {
        use super::*;

        #[test]
        fn print_options_enable_document_outline_without_changing_page_layout() {
            let a4 = print_options("a4");
            assert_eq!(a4["generateDocumentOutline"], true);
            assert_eq!(a4["transferMode"], "ReturnAsStream");
            assert_eq!(a4["paperWidth"], 8.27);
            assert_eq!(a4["paperHeight"], 11.69);
            assert_eq!(a4["marginTop"], 0.65);
            assert_eq!(a4["printBackground"], true);
            assert_eq!(print_options("us-letter")["paperWidth"], 8.5);
        }

        #[test]
        fn parses_base64_pdf_stream_chunk() {
            let chunk: StreamChunk = serde_json::from_value(json!({
                "data": "JVBERi0=",
                "base64Encoded": true,
                "eof": true
            }))
            .unwrap();
            assert_eq!(STANDARD.decode(chunk.data).unwrap(), b"%PDF-");
            assert!(chunk.eof);
        }

        #[test]
        fn accepts_empty_final_stream_chunk() {
            let chunk: StreamChunk = serde_json::from_value(json!({
                "data": "",
                "eof": true
            }))
            .unwrap();
            assert!(chunk.data.is_empty());
            assert!(!chunk.base64_encoded);
            assert!(chunk.eof);
        }
    }
}

#[cfg(windows)]
pub use windows_pdf::export_rendered_page;

#[cfg(not(windows))]
pub async fn export_rendered_page(
    _window: WebviewWindow,
    _path: &Path,
    _page_size: &str,
) -> Result<(), String> {
    Err("Rendered PDF export is currently supported on Windows only".into())
}
