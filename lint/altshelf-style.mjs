/**
 * House rules for the AltShelf monorepo, run by oxlint as a JS plugin.
 * Each rule exists because a design decision in the spec forbids the thing:
 * index files hide module boundaries, Lucide is not our icon set, Radix and Base UI are not our primitive library,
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
    s.startsWith('vaul/') ||
    s === '@base-ui/react' ||
    s.startsWith('@base-ui/react/'),
  'Radix, vaul and Base UI are not used; primitives come from @ui-sdk/react.'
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

// ── no-object-destructuring ──────────────────────────────────────────────────
// Ported from the maintainer's next-apps house plugin, where the rule was
// established. Object destructuring needs a reason: the two that exist are a
// real default (`variant = 'default'`) and a `...rest` filter, the latter being
// impossible to write without destructuring, which is what makes it a trigger.
// Everything else reads better through the object - `manifest.variants` says
// where the value came from, `const { variants }` does not.
//
// The convention predates the rule and kept losing, because destructuring is
// the overwhelming default in public React and TypeScript. A documentation line
// loses to that; a lint error does not.
//
// Array destructuring is untouched: it has no member-path alternative.

// Walk out through the wrappers a component is usually built with —
// observer(), memo(), forwardRef() — to the binding that names it.
function boundName(node) {
  if (node.id !== null && node.id !== undefined && node.id.type === 'Identifier') {
    return node.id.name
  }

  let ancestor = node.parent

  while (ancestor !== null && ancestor !== undefined && ancestor.type === 'CallExpression') {
    ancestor = ancestor.parent
  }

  if (
    ancestor !== null &&
    ancestor !== undefined &&
    ancestor.type === 'VariableDeclarator' &&
    ancestor.id.type === 'Identifier'
  ) {
    return ancestor.id.name
  }

  return null
}

function isComponent(node) {
  const name = boundName(node)

  return name !== null && /^[A-Z]/.test(name)
}

function hasDestructuringTrigger(pattern) {
  return pattern.properties.some((property) => {
    if (property.type === 'RestElement') {
      return true
    }

    return property.value !== null && property.value !== undefined && property.value.type === 'AssignmentPattern'
  })
}

const noObjectDestructuring = {
  meta: {
    type: 'problem',
    docs: {
      description:
        'Object destructuring is allowed only for a real default or a `...rest` filter; otherwise read fields off the object so the path documents where the value came from.'
    },
    schema: [],
    messages: {
      declaration:
        'Name this object instead of destructuring it — `const microphone = useMicrophone()`, then read `microphone.audioDevices`. Destructure only for a real default or a `...rest` filter (docs/patterns/code-style.md §5).',
      componentParameter:
        'Read fields off `props` instead of destructuring the parameter — `function Foo(props: FooProps)`, then `props.title`. Destructure only for a real default or a `...rest` filter (docs/patterns/code-style.md §5).'
    }
  },
  create(context) {
    return {
      VariableDeclarator(node) {
        if (node.id.type !== 'ObjectPattern' || hasDestructuringTrigger(node.id)) {
          return
        }

        context.report({ node: node.id, messageId: 'declaration' })
      },
      'FunctionDeclaration, FunctionExpression, ArrowFunctionExpression'(node) {
        if (!isComponent(node)) {
          return
        }

        for (const parameter of node.params) {
          const pattern = parameter.type === 'AssignmentPattern' ? parameter.left : parameter

          if (pattern.type !== 'ObjectPattern' || hasDestructuringTrigger(pattern)) {
            continue
          }

          context.report({ node: pattern, messageId: 'componentParameter' })
        }
      }
    }
  }
}

// ── no-inline-object-type ────────────────────────────────────────────────────
// code-style §4: every object type in a signature is declared and referenced by
// name. An anonymous `{ … }` in a parameter or a return type cannot be imported,
// extended or renamed, so callers re-type it by hand and the two copies drift.
//
// §4's own exception is encoded below: a signature that is itself a member of an
// already-named type — an event map, or a structural mirror of an external API
// such as pdf.js's `getViewport(params: { scale: number })` — keeps its inline
// members, because the surrounding type is the name.

const SIGNATURE_TYPES = new Set([
  'FunctionDeclaration',
  'FunctionExpression',
  'ArrowFunctionExpression',
  'TSDeclareFunction',
  'TSFunctionType',
  'TSConstructorType',
  'TSMethodSignature'
])

const PARAMETER_HOLDERS = new Set(['Identifier', 'ObjectPattern', 'ArrayPattern', 'RestElement'])

// Walk out of a type expression to the annotation that introduced it, and say
// whether that annotation is a parameter's or a return type's.
function signatureRole(node) {
  let ancestor = node.parent

  while (ancestor !== null && ancestor !== undefined) {
    if (ancestor.type === 'TSTypeAnnotation') {
      const owner = ancestor.parent

      if (owner === null || owner === undefined) {
        return null
      }

      if (SIGNATURE_TYPES.has(owner.type) && owner.returnType === ancestor) {
        return 'returnType'
      }

      if (PARAMETER_HOLDERS.has(owner.type)) {
        const holder = owner.parent === null || owner.parent === undefined ? null : owner.parent
        const carrier = holder !== null && holder.type === 'AssignmentPattern' ? holder.parent : holder

        if (carrier !== null && carrier !== undefined && SIGNATURE_TYPES.has(carrier.type)) {
          return 'parameter'
        }
      }

      return null
    }

    ancestor = ancestor.parent
  }

  return null
}

function isMemberOfNamedType(node) {
  let ancestor = node.parent

  while (ancestor !== null && ancestor !== undefined) {
    if (
      ancestor.type === 'TSInterfaceDeclaration' ||
      ancestor.type === 'TSTypeAliasDeclaration' ||
      ancestor.type === 'TSTypeLiteral'
    ) {
      return true
    }

    ancestor = ancestor.parent
  }

  return false
}

const noInlineObjectType = {
  meta: {
    type: 'problem',
    docs: {
      description:
        'Object types in a parameter or return position must be declared and referenced by name, so callers can import, extend and rename them.'
    },
    schema: [],
    messages: {
      parameter:
        "Declare this parameter's object type and reference it by name — `interface FooProps { … }`, then `props: FooProps`. An anonymous shape cannot be imported or extended (docs/patterns/code-style.md §4).",
      returnType:
        'Declare this return type and reference it by name — `interface FooResult { … }`, then `): FooResult`. An anonymous shape forces every caller to re-type it (docs/patterns/code-style.md §4).'
    }
  },
  create(context) {
    return {
      TSTypeLiteral(node) {
        const role = signatureRole(node)

        if (role === null || isMemberOfNamedType(node)) {
          return
        }

        context.report({ node, messageId: role })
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
    'next-image-sizes': nextImageSizes,
    'no-object-destructuring': noObjectDestructuring,
    'no-inline-object-type': noInlineObjectType
  }
}
