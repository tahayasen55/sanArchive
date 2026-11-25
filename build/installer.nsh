# On a first install electron-builder asks Windows for the "Programs" folder and reads 16 KB
# from the short text it gets back (multiUser.nsh, setInstallModePerUser). On some computers
# that memory does not exist and the installer closes without a message. When the folder is
# already in the registry that step is skipped, so it is written here first.
# An installed copy already has it: updates are not touched.
!macro preInit
  !ifndef BUILD_UNINSTALLER
    SetShellVarContext current
    ReadRegStr $0 HKCU "${INSTALL_REGISTRY_KEY}" InstallLocation
    ${if} $0 == ""
      WriteRegStr HKCU "${INSTALL_REGISTRY_KEY}" InstallLocation "$LocalAppData\Programs\${APP_FILENAME}"
    ${endif}
  !endif
!macroend
