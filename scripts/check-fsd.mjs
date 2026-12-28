import { readFileSync } from 'node:fs'
import { dirname, relative, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import ts from 'typescript'

const root = fileURLToPath(new URL('..', import.meta.url))
const sourceRoot = resolve(root, 'src')
const configPath = resolve(root, 'tsconfig.app.json')
const layers = ['shared', 'entities', 'features', 'widgets', 'pages', 'app']
const slicedLayers = new Set(['entities', 'features', 'widgets', 'pages'])

// The router imports each of these page entries as a separate lazy route.
const pageEntries = new Set([
  'pages/account/account-page.tsx',
  'pages/account/withdrawal-page.tsx',
  'pages/playlists/playlist-create-page.tsx',
  'pages/playlists/playlist-detail-page.tsx',
  'pages/playlists/playlist-rename-page.tsx',
  'pages/playlists/playlists-page.tsx',
])

const config = ts.getParsedCommandLineOfConfigFile(
  configPath,
  {},
  {
    ...ts.sys,
    onUnRecoverableConfigFileDiagnostic(diagnostic) {
      throw new Error(
        ts.flattenDiagnosticMessageText(diagnostic.messageText, '\n'),
      )
    },
  },
)
if (config.errors.length > 0) {
  throw new Error(
    config.errors
      .map(({ messageText }) =>
        ts.flattenDiagnosticMessageText(messageText, '\n'),
      )
      .join('\n'),
  )
}

function locate(file) {
  const parts = relative(sourceRoot, file).split(sep)
  const [folder, slice, ...entry] = parts
  const layer = folder === 'main.tsx' ? 'app' : folder
  return { layer, slice, entry: entry.join('/'), path: parts.join('/') }
}

function referenceFrom(node) {
  if (ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) {
    return node.moduleSpecifier
  }
  if (ts.isImportTypeNode(node) && ts.isLiteralTypeNode(node.argument)) {
    return node.argument.literal
  }
  if (ts.isExternalModuleReference(node)) return node.expression
  if (
    ts.isCallExpression(node) &&
    node.expression.kind === ts.SyntaxKind.ImportKeyword
  ) {
    return node.arguments[0]
  }
}

function targetFor(specifier, importer) {
  const modulePath = specifier.split('?')[0]
  const { resolvedModule } = ts.resolveModuleName(
    modulePath,
    importer,
    config.options,
    ts.sys,
  )
  if (resolvedModule) return locate(resolvedModule.resolvedFileName)

  // Vite handles assets and raw imports outside TypeScript module resolution.
  if (modulePath.startsWith('@/'))
    return locate(resolve(sourceRoot, modulePath.slice(2)))
  if (modulePath.startsWith('.'))
    return locate(resolve(dirname(importer), modulePath))
}

function isTestModule(path) {
  return path.startsWith('shared/tests/') || /\.(test|spec)\.tsx?$/.test(path)
}

function violationFor(importer, target) {
  if (isTestModule(target.path)) {
    return '앱 코드는 테스트 전용 모듈을 참조할 수 없습니다.'
  }
  const sliced = slicedLayers.has(target.layer)
  const sameLayer = importer.layer === target.layer
  const sameSlice = sameLayer && importer.slice === target.slice
  if (layers.indexOf(importer.layer) < layers.indexOf(target.layer)) {
    return '상위 레이어를 참조할 수 없습니다.'
  }
  if (sliced && sameLayer && !sameSlice) {
    return '같은 레이어의 다른 슬라이스를 참조할 수 없습니다.'
  }
  if (
    sliced &&
    !sameSlice &&
    !/^index\.tsx?$/.test(target.entry) &&
    !pageEntries.has(target.path)
  ) {
    return '다른 슬라이스는 공개 진입점으로 가져와야 합니다.'
  }
}

let violations = 0
for (const file of config.fileNames) {
  const importer = locate(file)
  if (!layers.includes(importer.layer) || isTestModule(importer.path)) continue

  const source = ts.createSourceFile(
    file,
    readFileSync(file, 'utf8'),
    ts.ScriptTarget.Latest,
    true,
  )
  function visit(node) {
    const reference = referenceFrom(node)
    if (reference && ts.isStringLiteralLike(reference)) {
      const target = targetFor(reference.text, file)
      const violation = target && violationFor(importer, target)
      if (violation) {
        const { line, character } = source.getLineAndCharacterOfPosition(
          reference.getStart(source),
        )
        console.error(
          `src/${importer.path}:${line + 1}:${character + 1} ${reference.text} — ${violation}`,
        )
        violations++
      }
    }
    ts.forEachChild(node, visit)
  }
  visit(source)
}

if (violations > 0) {
  process.exitCode = 1
} else {
  console.log('FSD import 규칙을 통과했습니다.')
}
