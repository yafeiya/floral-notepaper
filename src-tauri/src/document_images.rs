use std::path::{Component, Path, PathBuf};
use tauri::{AppHandle, Manager};

fn resolve_in_folder(base: &Path, link: &Path, direct_folder: bool) -> Option<PathBuf> {
    if !base.is_absolute()
        || link
            .components()
            .any(|c| matches!(c, Component::Prefix(_) | Component::RootDir))
    {
        return None;
    }
    let root = base.canonicalize().ok()?;
    let find = |relative: &Path| {
        let file = root.join(relative).canonicalize().ok()?;
        let ext = file.extension()?.to_str()?.to_ascii_lowercase();
        (file.starts_with(&root)
            && file.is_file()
            && matches!(
                ext.as_str(),
                "png" | "jpg" | "jpeg" | "webp" | "gif" | "svg" | "bmp" | "avif" | "ico" | "jfif"
            ))
        .then_some(file)
    };
    find(link).or_else(|| {
        // A user may select the figures folder itself, even if it has been renamed.
        let mut parts = link
            .components()
            .filter(|c| !matches!(c, Component::CurDir));
        if !direct_folder || !matches!(parts.next(), Some(Component::Normal(_))) {
            return None;
        }
        let tail: PathBuf = parts.collect();
        find(&tail)
    })
}

#[tauri::command]
pub fn images_resolve_document(
    app: AppHandle,
    base: PathBuf,
    relative: String,
    direct_folder: bool,
) -> Result<String, String> {
    let file = resolve_in_folder(&base, Path::new(&relative), direct_folder)
        .ok_or_else(|| format!("Image not found in the document folder: {relative}"))?;
    app.asset_protocol_scope()
        .allow_file(&file)
        .map_err(|e| e.to_string())?;
    Ok(dunce::simplified(&file).to_string_lossy().into_owned())
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn source_directory_and_selected_folder_resolve_the_same_image() {
        let parent = tempfile::tempdir().unwrap();
        let root = parent.path().join("project");
        let figures = root.join("图表");
        std::fs::create_dir_all(figures.join("sub")).unwrap();
        let file = figures.join("sub/测试 1.png");
        std::fs::write(&file, b"fixture").unwrap();
        let expected = Some(file.canonicalize().unwrap());
        assert_eq!(
            resolve_in_folder(&root, Path::new("图表/sub/测试 1.png"), false),
            expected
        );
        assert_eq!(
            resolve_in_folder(&figures, Path::new("figures/sub/测试 1.png"), true),
            expected
        );
        std::fs::write(root.join("outside.png"), b"outside").unwrap();
        assert!(resolve_in_folder(&figures, Path::new("../outside.png"), true).is_none());
    }
}
