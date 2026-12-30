# Prepare approved inputs and run the rehearsal under a fresh Windows AppContainer.
$ErrorActionPreference = 'Stop'
$project = (Resolve-Path -LiteralPath (Join-Path $PSScriptRoot '../../..')).Path
$phase = Join-Path $project 'docs/product-reimagining/ux-05'
$pinnedNode = Join-Path $project '.tools/node-v26.13.1-win-x64/node.exe'
$runId = 'ux05v04' + [guid]::NewGuid().ToString('N').Substring(0, 8)
$temp = (Resolve-Path -LiteralPath ([System.IO.Path]::GetTempPath())).Path
$caseRoot = Join-Path $temp ('hms-ux05-v04-' + $runId)
$bundle = Join-Path $caseRoot 'runner'
$store = Join-Path $caseRoot ('hms-ux05-biographies-' + $runId)

if ($temp.StartsWith($project, [StringComparison]::OrdinalIgnoreCase) -or
    ((Get-Item -LiteralPath $temp).Attributes -band [IO.FileAttributes]::ReparsePoint)) {
    throw 'Expected a regular temporary directory outside the project.'
}
New-Item -ItemType Directory -Path $caseRoot | Out-Null
New-Item -ItemType Directory -Path $bundle, $store, (Join-Path $bundle 'compiled') | Out-Null
Copy-Item -LiteralPath $pinnedNode -Destination (Join-Path $bundle 'node.exe')
Copy-Item -LiteralPath (Join-Path $phase 'verify-sandbox-release.mjs') -Destination $bundle
Copy-Item -LiteralPath (Join-Path $phase 'prepare-sandbox-fixture.mjs') -Destination $bundle
Copy-Item -LiteralPath (Join-Path $project '.tools/tests/src') -Destination (Join-Path $bundle 'compiled') -Recurse
foreach ($package in 'zod', 'react', '@tanstack/react-query', '@tanstack/query-core') {
    $destination = Join-Path $bundle ('node_modules/' + $package)
    New-Item -ItemType Directory -Force -Path (Split-Path -Parent $destination) | Out-Null
    Copy-Item -LiteralPath (Join-Path $project ('node_modules/' + $package)) -Destination $destination -Recurse
}
foreach ($fixture in 'docs/product-reimagining/ux-04/data/atlas-demo-v7.json',
    'docs/product-reimagining/ux-05/data/biography-additions.json') {
    $destination = Join-Path $bundle $fixture
    New-Item -ItemType Directory -Force -Path (Split-Path -Parent $destination) | Out-Null
    Copy-Item -LiteralPath (Join-Path $project $fixture) -Destination $destination
}
Set-Content -LiteralPath (Join-Path $caseRoot 'fake-private.json') -Value 'Disposable permission test.'
if (Get-ChildItem -LiteralPath $caseRoot -Force -Recurse | Where-Object { $_.Attributes -band [IO.FileAttributes]::ReparsePoint }) {
    throw 'Reparse points are outside the rehearsal scope.'
}
Push-Location -LiteralPath $bundle
try {
    $seedDigest = & $pinnedNode prepare-sandbox-fixture.mjs $caseRoot $store $runId
    if ($LASTEXITCODE -ne 0 -or $seedDigest -notmatch '^[0-9a-f]{64}$') { throw 'Demo fixture preparation failed.' }
} finally {
    Pop-Location
}

Add-Type -TypeDefinition @'
using System;
using System.ComponentModel;
using System.IO;
using System.Runtime.InteropServices;
using System.Text;
using System.Threading.Tasks;
using Microsoft.Win32.SafeHandles;

public static class Ux05AppContainer
{
    [StructLayout(LayoutKind.Sequential)]
    private struct StartupInfo
    {
        public uint Size;
        public IntPtr Reserved, Desktop, Title;
        public uint X, Y, XSize, YSize, XCountChars, YCountChars, FillAttribute, Flags;
        public ushort ShowWindow, ReservedCount;
        public IntPtr ReservedBytes, StandardInput, StandardOutput, StandardError;
    }

    [StructLayout(LayoutKind.Sequential)]
    private struct StartupInfoEx { public StartupInfo Startup; public IntPtr Attributes; }

    [StructLayout(LayoutKind.Sequential)]
    private struct ProcessInfo { public IntPtr Process, Thread; public uint ProcessId, ThreadId; }

    [StructLayout(LayoutKind.Sequential)]
    private struct Capabilities { public IntPtr Sid, Groups; public uint GroupCount, Reserved; }

    [StructLayout(LayoutKind.Sequential)]
    private struct SecurityAttributes { public uint Size; public IntPtr Descriptor; public int Inherit; }

    [DllImport("userenv.dll", CharSet = CharSet.Unicode, ExactSpelling = true)]
    private static extern int CreateAppContainerProfile(string name, string display, string description, IntPtr groups, uint count, out IntPtr sid);
    [DllImport("userenv.dll", CharSet = CharSet.Unicode, ExactSpelling = true)]
    private static extern int DeleteAppContainerProfile(string name);
    [DllImport("advapi32.dll")]
    private static extern IntPtr FreeSid(IntPtr sid);
    [DllImport("advapi32.dll", CharSet = CharSet.Unicode, SetLastError = true)]
    private static extern bool ConvertSidToStringSid(IntPtr sid, out IntPtr text);
    [DllImport("advapi32.dll", SetLastError = true)]
    private static extern bool OpenProcessToken(IntPtr process, uint access, out IntPtr token);
    [DllImport("advapi32.dll", SetLastError = true)]
    private static extern bool GetTokenInformation(IntPtr token, int kind, out int value, int size, out int read);
    [DllImport("kernel32.dll")]
    private static extern IntPtr LocalFree(IntPtr handle);
    [DllImport("kernel32.dll", SetLastError = true)]
    private static extern bool InitializeProcThreadAttributeList(IntPtr attributes, int count, int flags, ref IntPtr size);
    [DllImport("kernel32.dll", SetLastError = true)]
    private static extern bool UpdateProcThreadAttribute(IntPtr attributes, uint flags, IntPtr kind, IntPtr value,
        IntPtr size, IntPtr previous, IntPtr returned);
    [DllImport("kernel32.dll")]
    private static extern void DeleteProcThreadAttributeList(IntPtr attributes);
    [DllImport("kernel32.dll", CharSet = CharSet.Unicode, SetLastError = true)]
    private static extern bool CreateProcess(string application, StringBuilder command, IntPtr processAttributes,
        IntPtr threadAttributes, bool inheritHandles, uint flags, IntPtr environment, string directory,
        ref StartupInfoEx startup, out ProcessInfo process);
    [DllImport("kernel32.dll", SetLastError = true)]
    private static extern uint ResumeThread(IntPtr thread);
    [DllImport("kernel32.dll")]
    private static extern uint WaitForSingleObject(IntPtr handle, uint milliseconds);
    [DllImport("kernel32.dll", SetLastError = true)]
    private static extern bool GetExitCodeProcess(IntPtr handle, out uint code);
    [DllImport("kernel32.dll", SetLastError = true)]
    private static extern bool CreatePipe(out IntPtr read, out IntPtr write, ref SecurityAttributes attributes, uint size);
    [DllImport("kernel32.dll", SetLastError = true)]
    private static extern bool SetHandleInformation(IntPtr handle, uint mask, uint flags);
    [DllImport("kernel32.dll")]
    private static extern bool TerminateProcess(IntPtr handle, uint code);
    [DllImport("kernel32.dll")]
    private static extern bool CloseHandle(IntPtr handle);

    private static Win32Exception NativeFailure(string call)
    {
        var error = Marshal.GetLastWin32Error();
        return new Win32Exception(error, call + ": " + new Win32Exception(error).Message);
    }

    public static IntPtr Create(string name)
    {
        IntPtr sid;
        Marshal.ThrowExceptionForHR(CreateAppContainerProfile(name, name, "Disposable UX-05 rehearsal", IntPtr.Zero, 0, out sid));
        return sid;
    }

    public static string Sid(IntPtr sid)
    {
        IntPtr text;
        if (!ConvertSidToStringSid(sid, out text)) throw new Win32Exception();
        try { return Marshal.PtrToStringUni(text); }
        finally { LocalFree(text); }
    }

    public static void Remove(string name, IntPtr sid)
    {
        FreeSid(sid);
        Marshal.ThrowExceptionForHR(DeleteAppContainerProfile(name));
    }

    public static uint Run(IntPtr sid, string executable, string directory, string environment, out string diagnostics)
    {
        const uint ExtendedStartup = 0x00080000, NoWindow = 0x08000000, UnicodeEnvironment = 0x400, Suspended = 4;
        const int SecurityCapabilities = 0x00020009, HandleList = 0x00020002, TokenIsAppContainer = 29;
        diagnostics = "";
        IntPtr size = IntPtr.Zero;
        InitializeProcThreadAttributeList(IntPtr.Zero, 2, 0, ref size);
        var attributes = Marshal.AllocHGlobal(size);
        var capabilities = Marshal.AllocHGlobal(Marshal.SizeOf(typeof(Capabilities)));
        var env = Marshal.StringToHGlobalUni(environment);
        var handles = Marshal.AllocHGlobal(IntPtr.Size);
        IntPtr read = IntPtr.Zero, write = IntPtr.Zero;
        bool initialized = false;
        try
        {
            var pipe = new SecurityAttributes { Size = (uint)Marshal.SizeOf(typeof(SecurityAttributes)), Inherit = 1 };
            if (!CreatePipe(out read, out write, ref pipe, 0) || !SetHandleInformation(read, 1, 0)) throw NativeFailure("Create diagnostics pipe");
            Marshal.WriteIntPtr(handles, write);
            if (!InitializeProcThreadAttributeList(attributes, 2, 0, ref size)) throw NativeFailure("InitializeProcThreadAttributeList");
            initialized = true;
            Marshal.StructureToPtr(new Capabilities { Sid = sid }, capabilities, false);
            if (!UpdateProcThreadAttribute(attributes, 0, (IntPtr)SecurityCapabilities, capabilities,
                (IntPtr)Marshal.SizeOf(typeof(Capabilities)), IntPtr.Zero, IntPtr.Zero)) throw NativeFailure("UpdateProcThreadAttribute");
            if (!UpdateProcThreadAttribute(attributes, 0, (IntPtr)HandleList, handles,
                (IntPtr)IntPtr.Size, IntPtr.Zero, IntPtr.Zero)) throw NativeFailure("Restrict inherited handles");
            var startup = new StartupInfoEx { Attributes = attributes };
            startup.Startup.Size = (uint)Marshal.SizeOf(typeof(StartupInfoEx));
            startup.Startup.Flags = 0x100;
            startup.Startup.StandardInput = write;
            startup.Startup.StandardOutput = write;
            startup.Startup.StandardError = write;
            ProcessInfo child;
            var command = new StringBuilder("\"" + executable + "\" --preserve-symlinks --preserve-symlinks-main verify-sandbox-release.mjs");
            if (!CreateProcess(executable, command, IntPtr.Zero, IntPtr.Zero, true,
                ExtendedStartup | NoWindow | UnicodeEnvironment | Suspended, env, directory, ref startup, out child)) throw NativeFailure("CreateProcess");
            CloseHandle(write);
            write = IntPtr.Zero;
            bool ended = false;
            try
            {
                IntPtr token;
                if (!OpenProcessToken(child.Process, 8, out token)) throw NativeFailure("OpenProcessToken");
                try
                {
                    int value, written;
                    if (!GetTokenInformation(token, TokenIsAppContainer, out value, sizeof(int), out written) ||
                        value != 1) throw new InvalidOperationException("Worker token lacks AppContainer isolation.");
                }
                finally { CloseHandle(token); }
                using (var channel = new StreamReader(new FileStream(new SafeFileHandle(read, true), FileAccess.Read)))
                {
                    read = IntPtr.Zero;
                    var log = Task.Run(() => channel.ReadToEnd());
                    if (ResumeThread(child.Thread) == uint.MaxValue) throw NativeFailure("ResumeThread");
                    if (WaitForSingleObject(child.Process, 120000) != 0) throw new TimeoutException("Sandbox worker did not complete.");
                    ended = true;
                    uint result;
                    if (!GetExitCodeProcess(child.Process, out result)) throw new Win32Exception();
                    diagnostics = log.GetAwaiter().GetResult();
                    return result;
                }
            }
            finally
            {
                if (!ended)
                {
                    TerminateProcess(child.Process, 1);
                    WaitForSingleObject(child.Process, 5000);
                }
                CloseHandle(child.Thread);
                CloseHandle(child.Process);
            }
        }
        finally
        {
            if (read != IntPtr.Zero) CloseHandle(read);
            if (write != IntPtr.Zero) CloseHandle(write);
            if (initialized) DeleteProcThreadAttributeList(attributes);
            Marshal.FreeHGlobal(attributes);
            Marshal.FreeHGlobal(capabilities);
            Marshal.FreeHGlobal(env);
            Marshal.FreeHGlobal(handles);
        }
    }
}
'@

$containerSid = [Ux05AppContainer]::Create($runId)
try {
    $sid = [Ux05AppContainer]::Sid($containerSid)
    $acl = (Get-Command icacls.exe).Source
    & $acl $caseRoot /grant "*${sid}:(RX)" | Out-Null
    if ($LASTEXITCODE -ne 0) { throw 'Could not grant case directory traversal.' }
    & $acl $bundle /grant "*${sid}:(OI)(CI)(RX)" | Out-Null
    if ($LASTEXITCODE -ne 0) { throw 'Could not grant runner read access.' }
    & $acl $store /grant "*${sid}:(OI)(CI)(M)" | Out-Null
    if ($LASTEXITCODE -ne 0) { throw 'Could not grant scoped workspace write access.' }
    $environment = @(
        "APPDATA=$caseRoot"
        "HOMEDRIVE=$([IO.Path]::GetPathRoot($caseRoot).TrimEnd('\'))"
        "HOMEPATH=$($caseRoot.Substring(2))"
        "LOCALAPPDATA=$caseRoot"
        'NODE_ENV=development'
        "PATH=$env:SystemRoot\System32"
        "STUDIO_ATLAS_DEMO_ROOT=$store"
        "SystemRoot=$env:SystemRoot"
        "TEMP=$caseRoot"
        "TMP=$caseRoot"
        "USERPROFILE=$caseRoot"
        "UX05_SANDBOX_RUN=$runId"
        "UX05_SEED_SHA256=$seedDigest"
        "windir=$env:SystemRoot"
    ) -join [char]0
    $diagnostics = ''
    $result = [Ux05AppContainer]::Run($containerSid, (Join-Path $bundle 'node.exe'), $bundle, ($environment + [char]0), [ref]$diagnostics)
    if ($result -ne 0) {
        $failure = Join-Path $store 'failure.txt'
        if (Test-Path -LiteralPath $failure -PathType Leaf) { throw (Get-Content -Raw -Encoding UTF8 -LiteralPath $failure) }
        throw "Run $runId exited with code $result before emitting a receipt. $diagnostics"
    }
    $receipt = Get-Content -Raw -Encoding UTF8 -LiteralPath (Join-Path $store 'receipt.json') | ConvertFrom-Json
    $receipt.isolation | Add-Member -NotePropertyName windowsAppContainer -NotePropertyValue $true
    $receipt.isolation | Add-Member -NotePropertyName capabilities -NotePropertyValue 0
    $receipt.isolation | Add-Member -NotePropertyName inheritedHandle -NotePropertyValue 'anonymous diagnostics pipe only'
} finally {
    [Ux05AppContainer]::Remove($runId, $containerSid)
}
$receipt.isolation | Add-Member -NotePropertyName profileRemoved -NotePropertyValue $true
$receipt | ConvertTo-Json -Depth 25
