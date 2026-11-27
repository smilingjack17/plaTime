Option Explicit

Dim shell, files, projectDirectory, serverScript, dependencies, command
Set shell = CreateObject("WScript.Shell")
Set files = CreateObject("Scripting.FileSystemObject")

projectDirectory = files.GetParentFolderName(WScript.ScriptFullName)
serverScript = files.BuildPath(projectDirectory, "src\server.mjs")
dependencies = files.BuildPath(projectDirectory, "node_modules\psn-api\package.json")

If Not files.FileExists(serverScript) Then
  MsgBox "The PlayStation Playtime files are incomplete. Run launch-debug.bat for details.", vbExclamation, "PlayStation Playtime"
  WScript.Quit 1
End If

If Not files.FileExists(dependencies) Then
  MsgBox "The app dependency is missing. Double-click launch-debug.bat to restore it.", vbExclamation, "PlayStation Playtime"
  WScript.Quit 1
End If

shell.CurrentDirectory = projectDirectory
command = Chr(34) & "node.exe" & Chr(34) & " " & Chr(34) & serverScript & Chr(34)

On Error Resume Next
shell.Run command, 0, False
If Err.Number <> 0 Then
  Err.Clear
  MsgBox "Node.js could not start. Double-click launch-debug.bat for details.", vbExclamation, "PlayStation Playtime"
End If
On Error GoTo 0

Set files = Nothing
Set shell = Nothing
