# One-time move from the old H2 file (data/subscriptions.mv.db) to PostgreSQL.
# Starts the app with Docker, then copies accounts and subscriptions. The H2 file is only read.
# Stop the old backend first: it locks the file.
param(
    [string]$H2File = "$PSScriptRoot\..\data\subscriptions.mv.db"
)
$ErrorActionPreference = 'Stop'

function Assert-Success($what) {
    if ($LASTEXITCODE -ne 0) { throw "$what failed (exit code $LASTEXITCODE)." }
}

$H2File = (Resolve-Path $H2File).Path
$work = Join-Path ([IO.Path]::GetTempPath()) ("h2-move-" + [guid]::NewGuid())
New-Item -ItemType Directory $work | Out-Null
Push-Location "$PSScriptRoot\.."
try {
    try { Copy-Item $H2File "$work\old.mv.db" }
    catch { throw "Can't read $H2File. Stop the old backend and run this again." }

    $jar = Get-ChildItem "$HOME\.m2\repository\com\h2database\h2\*\h2-*.jar" -ErrorAction SilentlyContinue |
        Sort-Object LastWriteTime | Select-Object -Last 1 -ExpandProperty FullName
    if (-not $jar) {
        & .\mvnw.cmd -B -q dependency:get '-Dartifact=com.h2database:h2:2.4.240'
        Assert-Success 'Downloading H2'
        $jar = "$HOME\.m2\repository\com\h2database\h2\2.4.240\h2-2.4.240.jar"
    }

    # CSV keeps the difference between empty text (quoted) and no value (not quoted).
    $dir = $work.Replace('\', '/')
    $export = "call csvwrite('$dir/users.csv', 'select id, email, password_hash from app_user', 'charset=UTF-8'); " +
        "call csvwrite('$dir/subscriptions.csv', 'select id, owner_id, name, type, price, renewal_date, billing_cycle, status from subscription', 'charset=UTF-8')"
    & java -cp $jar org.h2.tools.Shell -url "jdbc:h2:file:$dir/old;IFEXISTS=TRUE" -user sa -sql $export | Out-Null
    Assert-Success 'Reading the H2 file'
    if (-not ((Test-Path "$work\users.csv") -and (Test-Path "$work\subscriptions.csv"))) {
        throw 'Reading the H2 file failed: it has no accounts table. Start the old backend once, then try again.'
    }

    & docker compose up -d --build --wait
    Assert-Success 'Starting the app'

    # One transaction: everything is copied, or nothing.
    [IO.File]::WriteAllText("$work\import.sql", @'
\set ON_ERROR_STOP on
begin;
lock table app_user, subscription;
do $$ begin
  if exists (select from app_user) or exists (select from subscription) then
    raise exception 'PostgreSQL already has data, so nothing was copied';
  end if;
end $$;
\copy app_user (id, email, password_hash) from '/tmp/h2-move/users.csv' with (format csv, header)
\copy subscription (id, owner_id, name, type, price, renewal_date, billing_cycle, status) from '/tmp/h2-move/subscriptions.csv' with (format csv, header)
select setval(pg_get_serial_sequence('subscription', 'id'), coalesce(max(id), 1), max(id) is not null) from subscription;
commit;
select (select count(*) from app_user) as accounts, (select count(*) from subscription) as subscriptions;
'@)
    & docker compose exec -T db mkdir -p /tmp/h2-move
    Assert-Success 'Preparing the copy'
    foreach ($name in 'users.csv', 'subscriptions.csv', 'import.sql') {
        & docker compose cp "$work\$name" "db:/tmp/h2-move/$name"
        Assert-Success "Copying $name"
    }
    & docker compose exec -T db psql -U subscriptions -d subscriptions -f /tmp/h2-move/import.sql
    Assert-Success 'Importing'
    Write-Host 'Done. Your accounts and subscriptions are in PostgreSQL. The H2 file was not changed.'
}
finally {
    # These hold password hashes; don't leave them behind. Stay quiet if the container isn't up.
    $ErrorActionPreference = 'Continue'
    & docker compose exec -T -u root db rm -rf /tmp/h2-move 2>$null
    Remove-Item -Recurse -Force $work -ErrorAction SilentlyContinue
    Pop-Location
}
