import { css as agenticCss, roles as agenticRoles, theme as agenticTheme } from "../../agentic-components/scripts/tokens.mjs"
import { css as avatarsCss, roles as avatarsRoles, theme as avatarsTheme } from "../../avatars/scripts/tokens.mjs"
import { css as buttonsCss, palette, roles as buttonsRoles, theme as buttonsTheme } from "../../buttons/scripts/tokens.mjs"
import { css as cardsCss, roles as cardsRoles, theme as cardsTheme } from "../../cards-carousels/scripts/tokens.mjs"
import { css as chartsCss, roles as chartsRoles, theme as chartsTheme } from "../../charts-data/scripts/tokens.mjs"
import { css as chatCss, roles as chatRoles, theme as chatTheme } from "../../chat/scripts/tokens.mjs"
import { css as emptyCss, roles as emptyRoles, theme as emptyTheme } from "../../empty-states/scripts/tokens.mjs"
import { css as illustrationsCss, roles as illustrationsRoles, theme as illustrationsTheme } from "../../illustrations/scripts/tokens.mjs"
import { css as inputsCss, roles as inputsRoles, theme as inputsTheme } from "../../inputs/scripts/tokens.mjs"
import { css as loadersCss, roles as loadersRoles, theme as loadersTheme } from "../../loaders/scripts/tokens.mjs"
import { css as menusCss, roles as menusRoles, theme as menusTheme } from "../../menus-popups/scripts/tokens.mjs"
import { css as mobileCss, roles as mobileRoles, theme as mobileTheme } from "../../mobile-components/scripts/tokens.mjs"
import { SITE } from "./about"
import { packages, type Package } from "./packages"
import { address, needs, packagesFor, parts, type NeededFile } from "./prompt"

/**
 * What `npx shadcn add` installs, made from the same list of components as the site, so a new one is in it by itself.
 * It is one flat list: r/registry.json names everything, and r/<component>.json holds one component with its code.
 */
type Values = Record<string, string>
type Rules = { [name: string]: string | Rules }
interface Tokens { css: Rules; theme: Values; roles: { light: Values; dark: Values } }

const buttons: Tokens = { css: buttonsCss, theme: buttonsTheme, roles: buttonsRoles }
/** To add a package: one line here. Community components may only use what Buttons has, and check.mjs sees to it. */
const tokens: Record<string, Tokens> = {
  mobile: { css: mobileCss, theme: mobileTheme, roles: mobileRoles },
  buttons,
  inputs: { css: inputsCss, theme: inputsTheme, roles: inputsRoles },
  cards: { css: cardsCss, theme: cardsTheme, roles: cardsRoles },
  charts: { css: chartsCss, theme: chartsTheme, roles: chartsRoles },
  loaders: { css: loadersCss, theme: loadersTheme, roles: loadersRoles },
  menus: { css: menusCss, theme: menusTheme, roles: menusRoles },
  avatars: { css: avatarsCss, theme: avatarsTheme, roles: avatarsRoles },
  empty: { css: emptyCss, theme: emptyTheme, roles: emptyRoles },
  illustrations: { css: illustrationsCss, theme: illustrationsTheme, roles: illustrationsRoles },
  chat: { css: chatCss, theme: chatTheme, roles: chatRoles },
  agentic: { css: agenticCss, theme: agenticTheme, roles: agenticRoles },
  community: buttons,
}

/**
 * The colours, springs and animations this code uses, and no others. Everything already in someone's theme stays as
 * it is: the CLI only adds the names that are missing, except for a theme.
 */
function styles(pack: Package, code: string) {
  const { css, theme, roles } = tokens[pack.id]
  // A name can be put together while the code runs, as in `--chart-${i}`. Then it may be any that starts like that.
  const begins = [...code.matchAll(/([a-z][a-z0-9-]*-)\$\{/g)].map((m) => m[1])
  const uses = (text: string, name: string) => begins.some((start) => name.startsWith(start)) || new RegExp(`(?<![a-z0-9])${name}(?![a-z0-9]|-[a-z0-9])`).test(text)
  const rules: Rules = {}
  const moves: Rules = {}
  let text = code
  // One rule can use another, such as a utility that plays an animation, so look again until nothing is new.
  for (let found = true; found; ) {
    found = false
    for (const [rule, body] of Object.entries(css)) {
      const [kind, name] = rule.split(" ")
      const list = kind === "@keyframes" ? moves : rules
      if (list[rule] || !uses(text, name)) continue
      list[rule] = body
      text += JSON.stringify(body)
      found = true
    }
  }
  // The CLI puts plain keyframes in the theme, where Tailwind drops the ones that only a style attribute plays.
  if (Object.keys(moves).length) rules["@layer base"] = moves
  const pick = (values: Values) => Object.fromEntries(Object.entries(values).filter(([name]) => uses(text, name)))
  const vars = Object.fromEntries(Object.entries({ theme: pick(theme), light: pick(roles.light), dark: pick(roles.dark) }).filter(([, values]) => Object.keys(values).length))
  return { ...(Object.keys(vars).length ? { cssVars: vars } : {}), ...(Object.keys(rules).length ? { css: rules } : {}) }
}

interface Entry {
  name: string
  type: string
  title: string
  description: string
  author?: string
  dependencies?: string[]
  devDependencies?: string[]
  registryDependencies?: string[]
  files?: { path: string; type: string; content: string }[]
  cssVars?: Record<string, Values>
  css?: Rules
}

const isHook = (file: NeededFile) => file.path.startsWith("hooks/")
const idOf = (file: NeededFile) => file.path.split("/").pop()!.replace(".tsx", "")

function component(pack: Package, id: string, title: string, description: string, src: string, by?: { name: string; link: string }): Entry {
  // Other components are installed as themselves. Hooks have no item of their own, so they come along as files.
  const all = needs(pack, src)
  const files = [{ path: `registry/${pack.id}/ui/${id}.tsx`, type: "registry:ui", content: src }]
  for (const f of all.filter(isHook)) files.push({ path: `registry/${pack.id}/${f.path}`, type: "registry:hook", content: f.code })
  const code = files.map((f) => f.content).join("\n")
  const npm = packagesFor(code)
  return {
    name: id,
    type: "registry:ui",
    title,
    description,
    ...(by ? { author: `${by.name} (${by.link})` } : {}),
    dependencies: npm.dependencies,
    ...(npm.devDependencies.length ? { devDependencies: npm.devDependencies } : {}),
    registryDependencies: all.filter((f) => !isHook(f)).map((f) => address(idOf(f))),
    files,
    ...styles(pack, code),
  }
}

export function registry() {
  const listed = new Set(packages.flatMap((p) => p.items.map((i) => i.id)))
  const items: Entry[] = [
    ...packages.flatMap((pack) => [
      ...pack.items.map((i) => component(pack, i.id, i.name, i.text, i.src, i.by)),
      // Parts have no page, but the components drawn with them need them.
      ...Object.entries(parts).filter(([id, part]) => part.folder === pack.id && !listed.has(id)).map(([id, part]) => component(pack, id, id, `A part of other ${pack.name.toLowerCase()} components.`, part.code)),
      { name: pack.id, type: "registry:block", title: pack.name, description: `Every component in ${pack.name}.`, registryDependencies: pack.items.map((i) => address(i.id)) },
    ]),
    { name: "theme", type: "registry:theme", title: "Mottl theme", description: "Mottl's own neutral colours in light and dark. Optional: it replaces the colours you have.", cssVars: palette },
  ]
  const names = items.map((i) => i.name)
  const twice = names.find((name, i) => names.indexOf(name) !== i)
  if (twice) throw new Error(`Two things are called "${twice}", and the shadcn CLI finds them by name. Rename one`)
  const index = {
    $schema: "https://ui.shadcn.com/schema/registry.json",
    name: "mottl",
    homepage: SITE,
    items: items.map((item) => (item.files ? { ...item, files: item.files.map(({ path, type }) => ({ path, type })) } : item)),
  }
  const json = (value: object) => `${JSON.stringify(value, null, 2)}\n`
  return {
    "r/registry.json": json(index),
    ...Object.fromEntries(items.map((item) => [`r/${item.name}.json`, json({ $schema: "https://ui.shadcn.com/schema/registry-item.json", ...item })])),
  }
}
