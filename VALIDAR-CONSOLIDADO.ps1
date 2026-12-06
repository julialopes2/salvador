$ErrorActionPreference = "Stop"
Set-Location $PSScriptRoot
if (!(Test-Path .env.local)) { throw "Arquivo .env.local ausente; abra a pasta interna original." }
if (!(Test-Path node_modules)) { npm.cmd ci --include=dev; if ($LASTEXITCODE -ne 0) { throw "Falha npm ci" } }
node scripts/atualizar-fotos-manifesto.mjs
if ($LASTEXITCODE -ne 0) { throw "Falha no manifesto" }
node --env-file=.env.local -e "for(const k of ['SUPABASE_URL','SUPABASE_PUBLISHABLE_KEY','SUPABASE_SERVICE_ROLE_KEY','VITE_SUPABASE_URL','VITE_SUPABASE_PUBLISHABLE_KEY','GEMINI_API_KEY','MERCADO_PAGO_ACCESS_TOKEN']) if(!process.env[k]) {console.error('Ausente: '+k);process.exitCode=1}"
if ($LASTEXITCODE -ne 0) { throw "Configuracao incompleta" }
$veiculos=Join-Path $HOME 'Downloads\05_MICRODADOS_VEICULOS_2025.xlsx'
if (Test-Path $veiculos) {
  node -e "import('exceljs').catch(()=>process.exit(1))"
  if ($LASTEXITCODE -ne 0) { npm.cmd install --no-save exceljs; if ($LASTEXITCODE -ne 0) { throw "Falha na leitura de planilha" } }
  node --env-file=.env.local scripts/importar-ocorrencias.mjs veiculos $veiculos
  if ($LASTEXITCODE -ne 0) { Write-Warning 'Base de veiculos nao processada. Continuar sem publicar dados invalidos.' }
  else { Write-Host 'Confira o total da planilha e, se correto, execute o comando --aplicar do LEIA-ME.' }
}
# Teste e build com as variaveis publicas corretas; o servidor le segredos em runtime.
node --env-file=.env.local .\node_modules\vitest\vitest.mjs run
$testCode=$LASTEXITCODE
node --env-file=.env.local .\node_modules\vite\bin\vite.js build --config vite.production.config.ts
$buildCode=$LASTEXITCODE
Write-Host "Resultado: testes=$testCode build=$buildCode (0 = sucesso)"
if ($buildCode -ne 0 -or $testCode -ne 0) { exit 1 }
