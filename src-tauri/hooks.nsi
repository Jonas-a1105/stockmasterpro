!macro NSIS_HOOK_POSTINSTALL
  # Crea el acceso directo en el Escritorio
  CreateShortCut "$DESKTOP\${PRODUCT_NAME}.lnk" "$INSTDIR\${MAIN_BINARY_NAME}.exe"
!macroend

!macro NSIS_HOOK_POSTUNINSTALL
  # Borra el acceso directo cuando el usuario desinstale la aplicación
  Delete "$DESKTOP\${PRODUCT_NAME}.lnk"
!macroend
