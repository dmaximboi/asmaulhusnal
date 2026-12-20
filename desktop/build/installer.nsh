!include "LogicLib.nsh"

!macro customInit
  ; Electron 45 requires Windows 10 version 1809 (build 17763) or later.
  ; Block older systems before files are installed.
  SetRegView 64
  ReadRegStr $0 HKLM "SOFTWARE\Microsoft\Windows NT\CurrentVersion" "CurrentBuildNumber"
  \$\{If} $0 == ""
    MessageBox MB_ICONSTOP|MB_OK "Asma Island requires Windows 10 version 1809 (build 17763) or later."
    Abort
  \$\{EndIf}
  \$\{If} $0 < 17763
    MessageBox MB_ICONSTOP|MB_OK "This computer is running an unsupported version of Windows. Asma Island requires Windows 10 version 1809 (build 17763) or later."
    Abort
  \$\{EndIf}
!macroend

!macro customUnInstall
  ; The app intentionally stays alive in the notification area when its windows
  ; are closed. Stop that resident process before NSIS removes installed files.
  ; /T also closes any child processes launched by the application.
  ExecWait '"$SYSDIR\taskkill.exe" /F /T /IM "Asma Island.exe"'
  Sleep 800

  ; Remove the per-user Windows startup entry created by app.setLoginItemSettings.
  SetRegView 64
  DeleteRegValue HKCU "Software\Microsoft\Windows\CurrentVersion\Run" "Asma Island"

  ; Keep the user's settings/data in %APPDATA% so reinstalling does not erase
  ; preferences. The application process and startup hook are removed above.
!macroend
