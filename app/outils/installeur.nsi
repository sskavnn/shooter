; Installateur Windows : un double-clic, pas de question, pas de droits administrateur.
; Lancé par outils/installeur.mjs après electron-builder, avec makensis (aucun besoin de wine).
Unicode true
!include "MUI2.nsh"
Name "FPS"
OutFile "..\dist\FPS-installer.exe"
InstallDir "$LOCALAPPDATA\Programs\FPS"
RequestExecutionLevel user
SetCompressor /SOLID lzma
!define MUI_ICON "..\dist\.icon-ico\icon.ico"
!define MUI_UNICON "..\dist\.icon-ico\icon.ico"
AutoCloseWindow true
!insertmacro MUI_PAGE_INSTFILES
!insertmacro MUI_LANGUAGE "French"
!define CLE "Software\Microsoft\Windows\CurrentVersion\Uninstall\FPS"

Section
  RMDir /r "$INSTDIR\resources"
  SetOutPath "$INSTDIR"
  File /r "..\dist\win-unpacked\*.*"
  WriteUninstaller "$INSTDIR\Désinstaller.exe"
  CreateShortcut "$SMPROGRAMS\FPS.lnk" "$INSTDIR\FPS.exe"
  CreateShortcut "$DESKTOP\FPS.lnk" "$INSTDIR\FPS.exe"
  WriteRegStr HKCU "${CLE}" "DisplayName" "FPS"
  WriteRegStr HKCU "${CLE}" "DisplayIcon" "$INSTDIR\FPS.exe"
  WriteRegStr HKCU "${CLE}" "UninstallString" '"$INSTDIR\Désinstaller.exe"'
SectionEnd

Function .onInstSuccess
  Exec '"$INSTDIR\FPS.exe"'
FunctionEnd

; les skins et réglages sont dans %APPDATA% : la désinstallation ne les touche pas
Section "Uninstall"
  Delete "$SMPROGRAMS\FPS.lnk"
  Delete "$DESKTOP\FPS.lnk"
  RMDir /r "$INSTDIR"
  DeleteRegKey HKCU "${CLE}"
SectionEnd
