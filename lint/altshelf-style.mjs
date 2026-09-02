/**
 * House rules for the AltShelf monorepo, run by oxlint as a JS plugin.
 * Each rule exists because a design decision in the spec forbids the thing:
 * index files hide module boundaries, Lucide and Radix are not our icon set or primitive library,
 * and a filled next/image without `sizes` downloads the desktop asset on a phone.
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

function importBan(name, matches, message) {
  return {
    meta: { type: 'problem', docs: { description: message } },
    create(context) {
      return {
        ImportDeclaration(node) {
          const source = String(node.source.value)
          if (matches(source)) {
            context.report({ node, message: `${message} (imported "${source}")` })
          }
        }
      }
    }
  }
}

const noLucide = importBan(
  'no-lucide',
  (s) => s === 'lucide-react' || s.startsWith('lucide-react/'),
  'Lucide is not used; import icons from @hugeicons/core-free-icons through @hugeicons/react.'
)

const noRadix = importBan(
  'no-radix',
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
    docs: { description: 'A next/image with `fill` must declare `sizes`, or phones download the desktop asset.' }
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
