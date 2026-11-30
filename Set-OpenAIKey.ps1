# Run with Windows PowerShell. The secret stays out of command history and process arguments.
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Windows.Forms
Add-Type -AssemblyName System.Drawing
[Windows.Forms.Application]::EnableVisualStyles()

$form = New-Object Windows.Forms.Form
$form.Text = 'KaamParchi - OpenAI API key'
$form.StartPosition = 'CenterScreen'
$form.FormBorderStyle = 'FixedDialog'
$form.TopMost = $true
$form.MaximizeBox = $false
$form.MinimizeBox = $false
$form.ClientSize = New-Object Drawing.Size(480,180)
$prompt = New-Object Windows.Forms.Label
$prompt.Location = New-Object Drawing.Point(16,14)
$prompt.Size = New-Object Drawing.Size(450,36)
$prompt.Text = 'Paste your OpenAI project key. Save stores it in the local KaamParchi .env file.'
$entry = New-Object Windows.Forms.TextBox
$entry.Location = New-Object Drawing.Point(16,56)
$entry.Width = 446
$entry.UseSystemPasswordChar = $true
$feedback = New-Object Windows.Forms.Label
$feedback.Location = New-Object Drawing.Point(16,88)
$feedback.Size = New-Object Drawing.Size(446,36)
$feedback.ForeColor = [Drawing.Color]::DarkRed
$save = New-Object Windows.Forms.Button
$save.Text = 'Save key'
$save.Location = New-Object Drawing.Point(250,132)
$save.Width = 100
$cancel = New-Object Windows.Forms.Button
$cancel.Text = 'Cancel'
$cancel.Location = New-Object Drawing.Point(362,132)
$cancel.Width = 100
$cancel.DialogResult = [Windows.Forms.DialogResult]::Cancel
$form.Controls.AddRange(@($prompt,$entry,$feedback,$save,$cancel))
$form.AcceptButton = $save
$form.CancelButton = $cancel
$envPath = Join-Path $PSScriptRoot '.env'
$save.Add_Click({
    $value = $entry.Text.Trim()
    if ($value -cnotmatch '^sk-[a-zA-Z0-9_.-]{12,}$') {
        $feedback.Text = 'Enter the full secret key from the OpenAI API keys page.'
        return
    }
    try {
        if (![IO.File]::Exists($envPath)) {
            $stream = [IO.File]::Open($envPath,'CreateNew','Write','None')
            $stream.Dispose()
            $security = New-Object Security.AccessControl.FileSecurity
            $security.SetAccessRuleProtection($true,$false)
            $sid = [Security.Principal.WindowsIdentity]::GetCurrent().User
            $rule = New-Object Security.AccessControl.FileSystemAccessRule($sid,'FullControl','Allow')
            $security.AddAccessRule($rule)
            Set-Acl -LiteralPath $envPath -AclObject $security
        }
        $old = [IO.File]::ReadAllText($envPath)
        $row = 'OPENAI_API_KEY=' + $value
        $pattern = '(?m)^[ \t]*(?:export[ \t]+)?OPENAI_API_KEY[ \t]*=[^\r\n]*'
        $updated = if ([regex]::IsMatch($old,$pattern)) {
            [regex]::Replace($old,$pattern,$row)
        } else {
            if ($old -and !$old.EndsWith([Environment]::NewLine)) { $old += [Environment]::NewLine }
            $old + $row + [Environment]::NewLine
        }
        [IO.File]::WriteAllText($envPath,$updated,(New-Object Text.UTF8Encoding($false)))
        $entry.Clear()
        $form.DialogResult = [Windows.Forms.DialogResult]::OK
    } catch {
        $feedback.Text = 'Could not save the key. Check write access to the project .env file.'
    }
})
$form.Add_Shown({$entry.Focus() | Out-Null})
try {
    if ($form.ShowDialog() -eq [Windows.Forms.DialogResult]::OK) {
        [Windows.Forms.MessageBox]::Show('Key saved. Restart the KaamParchi server and refresh the page to enable cloud dictation.','KaamParchi') | Out-Null
    }
} finally { $entry.Clear(); $form.Dispose() }
