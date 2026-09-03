/**
 * House rules for the AltShelf monorepo, run by oxlint as a JS plugin.
 * Each rule exists because a design decision in the spec forbids the thing:
 * index files hide module boundaries, Lucide and Radix are not our icon set or primitive library,
 * and a filled next/image without `sizes` downloads the desktop asset on a phone.
 * The bans cover every way a module name can enter a file, not just a static import: a re-export or a
 * dynamic import pulls the same package into the bundle.
 */

const INDEX_FILE = /(^|[\\/])index\.(ts|tsx|js|jsx|mjs|cjs|mts|cts)$/

const noIndexFiles = {
  meta: {
    type: 'problem',
    docs: { description: 'Forbid files named index.* — every module is imported by its own path.' }
  },
  create(context) {
    return {
      Program(node) {
        if (INDEX_FILE.test(context.filename)) {
          context.report({
            node,
            message:
              'index files are forbidden; export the module under its own name and list it in package.json exports.'
          })
        }
      }
    }
  }
}

function importBan(matches, message) {
  return {
    meta: { type: 'problem', docs: { description: message } },
    create(context) {
      // `node.source` is null on an `export const`; a dynamic import's source is only a literal when
      // the specifier is written out, and a computed specifier is not something this rule can judge.
      const check = (node, sourceNode) => {
        if (sourceNode?.type !== 'Literal' || typeof sourceNode.value !== 'string') {
          return
        }
        if (matches(sourceNode.value)) {
          context.report({ node, message: `${message} (imported "${sourceNode.value}")` })
        }
      }
      return {
        ImportDeclaration: (node) => check(node, node.source),
        ImportExpression: (node) => check(node, node.source),
        ExportNamedDeclaration: (node) => check(node, node.source),
        ExportAllDeclaration: (node) => check(node, node.source)
      }
    }
  }
}

const noLucide = importBan(
  (s) => s === 'lucide-react' || s.startsWith('lucide-react/'),
  'Lucide is not used; import icons from @hugeicons/core-free-icons through @hugeicons/react.'
)

const noRadix = importBan(
  (s) =>
    s.startsWith('@radix-ui/') ||
    s === 'radix-ui' ||
    s.startsWith('radix-ui/') ||
    s === 'vaul' ||
    s.startsWith('vaul/'),
  'Radix and vaul are not used; primitives come from @base-ui/react.'
)

const nextImageSizes = {
  meta: {
    type: 'problem',
    docs: {
      description:
        'A next/image with `fill` must declare `sizes`, or phones download the desktop asset. Only `fill` is checked: a responsive width lives in a class name or a stylesheet, which no AST rule can read.'
    }
  },
  create(context) {
    const imageNames = new Set()
    return {
      ImportDeclaration(node) {
        if (node.source.value !== 'next/image') {
          return
        }
        for (const specifier of node.specifiers) {
          if (specifier.type === 'ImportDefaultSpecifier') {
            imageNames.add(specifier.local.name)
          }
        }
      },
      JSXOpeningElement(node) {
        if (node.name.type !== 'JSXIdentifier' || !imageNames.has(node.name.name)) {
          return
        }
        const attributes = node.attributes.filter((a) => a.type === 'JSXAttribute')
        const has = (name) => attributes.some((a) => a.name.name === name)
        if (has('fill') && !has('sizes')) {
          context.report({ node, message: 'next/image with `fill` needs a `sizes` attribute.' })
        }
      }
    }
  }
}

export default {
  meta: { name: 'altshelf-style' },
  rules: {
    'no-index-files': noIndexFiles,
    'no-lucide': noLucide,
    'no-radix': noRadix,
    'next-image-sizes': nextImageSizes
  }
}
