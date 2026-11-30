!include "LogicLib.nsh"

!macro customInit
  ; Electron 45 requires Windows 10 version 1809 (build 17763) or later.
  ; Block older systems before files are installed.
  SetRegView 64
  ReadRegStr $0 HKLM "SOFTWARE\Microsoft\Windows NT\CurrentVersion" "CurrentBuildNumber"
  ${If} $0 == ""
    MessageBox MB_ICONSTOP|MB_OK "Asma Island requires Windows 10 version 1809 (build 17763) or later."
    Abort
  ${EndIf}
  ${If} $0 < 17763
    MessageBox MB_ICONSTOP|MB_OK "This computer is running an unsupported version of Windows. Asma Island requires Windows 10 version 1809 (build 17763) or later."
    Abort
  ${EndIf}
!macroend
