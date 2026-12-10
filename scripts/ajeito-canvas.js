/**
 * Ajeito — Bundle Executável IIFE (`scripts/ajeito-canvas.js`)
 * Arquivo pronto para execução direta no navegador servido por `ajeito-server.mjs`
 * em `http://localhost:4747/ajeito-canvas.js`.
 * Gerado automaticamente pelo Bundler Embutido Zero-Configuração do Ajeito.
 */
(function () {
'use strict';
if (typeof window === 'undefined' || window.__AJEITO_INSTANCE__) {
return;
}
    
                            
                             
          
     
const NON_TEXT_INPUT_TYPES = new Set([
'color', 'range', 'checkbox', 'radio', 'button', 'submit', 'reset', 'file', 'image', 'hidden',
]);
class EventShield {
active = false;
isInlineEditingText = false;
callbacks;
boundPointerInterceptor;
boundKeydownInterceptor;
constructor(callbacks = {}) {
this.callbacks = callbacks;
this.boundPointerInterceptor = this.handlePointerOrFormEvent.bind(this);
this.boundKeydownInterceptor = this.handleKeydown.bind(this);
}
static isEventInsideAjeitoUI(e) {
if (typeof e.composedPath === 'function') {
const path = e.composedPath();
for (const node of path) {
if (node instanceof HTMLElement && node.id === 'ajeito-root') {
return true;
}
}
}
const target = e.target;
return Boolean(target && target.closest && target.closest('#ajeito-root'));
}
static isEditableKeyTarget(e) {
let node = e.target;
if (typeof e.composedPath === 'function') {
const path = e.composedPath();
if (path && path.length > 0) node = path[0];
}
const el = node;
if (!el) return false;
if (el.isContentEditable) return true;
const tag = typeof el.tagName === 'string' ? el.tagName.toUpperCase() : '';
return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
}
static isTextEntryTarget(e) {
let node = e.target;
if (typeof e.composedPath === 'function') {
const path = e.composedPath();
if (path && path.length > 0) node = path[0];
}
const el = node;
if (!el) return false;
if (el.isContentEditable) return true;
const tag = typeof el.tagName === 'string' ? el.tagName.toUpperCase() : '';
if (tag === 'TEXTAREA') return !(el).readOnly && !(el).disabled;
if (tag === 'INPUT') {
const input = el;
if (input.readOnly || input.disabled) return false;
const type = String(input.type || input.getAttribute?.('type') || 'text').toLowerCase();
return !NON_TEXT_INPUT_TYPES.has(type);
}
return false;
}
enable() {
if (this.active) return;
this.active = true;
const blockedEvents = ['click', 'dblclick', 'submit', 'auxclick'];
for (const evtName of blockedEvents) {
window.addEventListener(evtName, this.boundPointerInterceptor, true);
}
window.addEventListener('keydown', this.boundKeydownInterceptor, true);
}
disable() {
if (!this.active) return;
this.active = false;
const blockedEvents = ['click', 'dblclick', 'submit', 'auxclick'];
for (const evtName of blockedEvents) {
window.removeEventListener(evtName, this.boundPointerInterceptor, true);
}
window.removeEventListener('keydown', this.boundKeydownInterceptor, true);
}
isActive() {
return this.active;
}
setInlineEditingText(editing) {
this.isInlineEditingText = editing;
}
handlePointerOrFormEvent(e) {
if (!this.active) return;
if (EventShield.isEventInsideAjeitoUI(e)) {
return;
}
if (this.isInlineEditingText && e.type === 'dblclick') {
const target = e.target;
if (target && (target.isContentEditable || (typeof target.closest === 'function' && target.closest('[contenteditable="true"]')))) {
e.stopImmediatePropagation();
return;
}
}
e.preventDefault();
e.stopPropagation();
e.stopImmediatePropagation();
}
dispatchUndoRedo(e) {
if (!(e.ctrlKey || e.metaKey) || typeof e.key !== 'string') return false;
if (e.key.toLowerCase() === 'z' && !e.shiftKey) {
e.preventDefault();
e.stopPropagation();
this.callbacks.onUndoShortcut?.();
return true;
}
if ((e.key.toLowerCase() === 'z' && e.shiftKey) || (e.key.toLowerCase() === 'y' && !e.shiftKey)) {
e.preventDefault();
e.stopPropagation();
this.callbacks.onRedoShortcut?.();
return true;
}
return false;
}
handleKeydown(e) {
if (!this.active) return;
if (e.isComposing || e.keyCode === 229) return;
const insideUi = EventShield.isEventInsideAjeitoUI(e);
const dialogOpen = insideUi && e.composedPath?.().some((node) =>
(node).nodeName === 'DIALOG' && (node).open);
const layersShortcut = e.altKey && (e.key.toLowerCase() === 'l' || e.code === 'KeyL');
if (layersShortcut && !dialogOpen && !this.isInlineEditingText && this.callbacks.onToggleLayersShortcut &&
!(insideUi ? EventShield.isTextEntryTarget(e) : EventShield.isEditableKeyTarget(e))) {
e.preventDefault();
e.stopPropagation();
this.callbacks.onToggleLayersShortcut();
return;
}
if (dialogOpen) return;
if (insideUi || this.isInlineEditingText) {
if (!this.isInlineEditingText && insideUi && !EventShield.isTextEntryTarget(e)) {
if (this.dispatchUndoRedo(e)) return;
}
if (e.key === 'Escape' && !this.isInlineEditingText && this.callbacks.onEscapePressed) {
this.callbacks.onEscapePressed();
}
return;
}
if (EventShield.isEditableKeyTarget(e)) {
if (e.key === 'Escape' && this.callbacks.onEscapePressed) {
e.preventDefault();
e.stopPropagation();
this.callbacks.onEscapePressed();
}
return;
}
if (e.key === 'Enter' && e.shiftKey && !e.ctrlKey && !e.metaKey && !e.altKey && this.callbacks.onSelectParentShortcut) {
e.preventDefault();
e.stopPropagation();
this.callbacks.onSelectParentShortcut();
return;
}
if (e.key === 'Enter' && !e.shiftKey && !e.ctrlKey && !e.metaKey && !e.altKey && this.callbacks.onSelectChildShortcut) {
e.preventDefault();
e.stopPropagation();
this.callbacks.onSelectChildShortcut();
return;
}
if (this.dispatchUndoRedo(e)) return;
if (e.key === 'Escape') {
e.preventDefault();
e.stopPropagation();
this.callbacks.onEscapePressed?.();
return;
}
if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) {
if (this.callbacks.onArrowNudge) {
e.preventDefault();
e.stopPropagation();
const step = e.shiftKey ? 8 : 1;
const dx = e.key === 'ArrowRight' ? step : e.key === 'ArrowLeft' ? -step : 0;
const dy = e.key === 'ArrowDown' ? step : e.key === 'ArrowUp' ? -step : 0;
this.callbacks.onArrowNudge(dx, dy, e.shiftKey);
}
}
}
}
function bindDragStart(element, start) {
element.addEventListener('mousedown', (event) => {
if (event.button === 0) start(event);
});
element.addEventListener('pointerdown', (event) => {
if (event.pointerType !== 'mouse' && event.isPrimary && event.button === 0) start(event);
});
}
function listenForDrag(pointerId, move, end) {
const moveType = pointerId === undefined ? 'mousemove' : 'pointermove';
const upType = pointerId === undefined ? 'mouseup' : 'pointerup';
const matches = (event) => pointerId === undefined ||
('pointerId' in event && event.pointerId === pointerId);
const cleanup = () => {
window.removeEventListener(moveType, onMove, true);
window.removeEventListener(upType, onUp, true);
window.removeEventListener('pointercancel', onCancel, true);
window.removeEventListener('blur', onBlur);
};
const finish = (event) => {
cleanup();
end(event);
};
const onMove = (event) => {
if (!matches(event)) return;
if (event.buttons === 0) finish(null);
else move(event);
};
const onUp = (event) => { if (matches(event)) finish(event); };
const onCancel = (event) => { if (matches(event)) finish(null); };
const onBlur = () => finish(null);
window.addEventListener(moveType, onMove, true);
window.addEventListener(upType, onUp, true);
if (pointerId !== undefined) window.addEventListener('pointercancel', onCancel, true);
window.addEventListener('blur', onBlur);
return cleanup;
}
const PRESS_DRAG_THRESHOLD_PX = 6;
const DOUBLE_PRESS_WINDOW_MS = 450;
function classifyPressDown(input) {
if (input.button !== 0 || input.insideUI || input.editable) return 'ignore';
if (input.shift || input.multi) return 'select';
if (input.doubleSequence) return 'select';
if (input.hasSelected && input.targetInsideSelected) return 'press-selected';
return 'select';
}
function resolvePressOutcome(points) {
const threshold = points.threshold === undefined ? PRESS_DRAG_THRESHOLD_PX : points.threshold;
const moved = Math.hypot(points.endX - points.startX, points.endY - points.startY);
return moved > 0 && moved >= threshold ? 'drag' : 'promote';
}
function isDoublePress(previous, now, target) {
if (!previous || previous.target !== target) return false;
const diff = now - previous.time;
return diff >= 0 && diff <= DOUBLE_PRESS_WINDOW_MS;
}
function shouldStartDrag(input) {
if (input.button !== 0 || input.insideUI || input.editable) return false;
if (input.shift || input.multi) return false;
if (!input.hasSelected) return false;
return input.hasParent !== false;
}
function normalizeSourceFilePath(rawPath) {
if (!rawPath || typeof rawPath !== 'string') return null;
let cleaned = rawPath
.trim()
.replace(/^webpack-internal:\/\/\/(\([^)]+\)\/)?/, '')
.replace(/^file:\/\/\//, '')
.replace(/^https?:\/\/[^/]+\//, '')
.replace(/\?.*$/, '')
.replace(/\\/g, '/');
const withLeadingSlash = cleaned.startsWith('/') ? cleaned : '/' + cleaned.replace(/^\.\//, '');
const projectMarkers = ['/src/', '/app/', '/pages/', '/components/', '/packages/', '/apps/'];
for (const marker of projectMarkers) {
const idx = withLeadingSlash.indexOf(marker);
if (idx !== -1) {
return withLeadingSlash.slice(idx + 1);
}
}
return cleaned.replace(/^\/+/, '') || null;
}
function parseReact19DebugStack(stackString) {
const lines = stackString.split('\n');
for (const line of lines) {
if (
line.includes('node_modules') ||
line.includes('react-dom') ||
line.includes('ajeito-canvas')
) {
continue;
}
const match = line.match(
/(?:\(|at\s+)(https?:\/\/[^\s)]+|webpack-internal:\/\/\/[^\s)]+|file:\/\/\/[^\s)]+|[a-zA-Z]:[\\/][^\s)]+|\/[^\s)]+):(\d+):(\d+)\)?/
);
if (match) {
const rawUrl = match[1];
const lineNum = parseInt(match[2], 10);
const colNum = parseInt(match[3], 10);
return {
fileName: normalizeSourceFilePath(rawUrl),
lineNumber: Number.isNaN(lineNum) ? null : lineNum,
columnNumber: Number.isNaN(colNum) ? null : colNum,
};
}
}
return { fileName: null, lineNumber: null, columnNumber: null };
}
const ATOM_NAME_PATTERNS =
/^(Button|IconButton|Badge|Tag|Input|TextInput|Textarea|Select|Checkbox|Radio|Switch|Toggle|Avatar|Icon|Label|Tooltip|Spinner|Skeleton|Separator|Divider|Chip|Link|Text|Heading)$/i;
const MOLECULE_NAME_PATTERNS =
/(Card|Field|FormItem|InputGroup|SearchBar|MenuItem|NavItem|ListItem|Stat|Metric|Alert|Toast|Banner|Breadcrumb|Pagination|Tabs|Accordion|Dropdown|Popover|Dialog|Modal|EmptyState)/i;
const ORGANISM_NAME_PATTERNS =
/(Header|Navbar|Footer|Sidebar|Hero|Pricing|Section|Table|DataGrid|Form|Feed|Timeline|Kanban|Dashboard|Carousel|Gallery|Auth|Checkout)/i;
const PAGE_NAME_PATTERNS = /(Page|View|Screen|Layout|Template|Route)$/i;
function isPrimitivePathOrName(fileName, componentName) {
const lowerFile = (fileName || '').toLowerCase();
if (
lowerFile.includes('/ui/') ||
lowerFile.includes('/atoms/') ||
lowerFile.includes('/molecules/') ||
lowerFile.includes('/primitives/') ||
lowerFile.includes('/design-system/')
) {
return true;
}
return ATOM_NAME_PATTERNS.test(componentName);
}
function classifyAtomicRole(fileName, componentName, stackDepthIndex) {
const lowerFile = (fileName || '').toLowerCase();
if (
lowerFile.includes('/app/') ||
lowerFile.includes('/pages/') ||
lowerFile.includes('/routes/') ||
lowerFile.includes('/views/')
) {
if (
lowerFile.endsWith('page.tsx') ||
lowerFile.endsWith('page.jsx') ||
lowerFile.endsWith('layout.tsx') ||
PAGE_NAME_PATTERNS.test(componentName)
) {
return 'page';
}
}
if (lowerFile.includes('/atoms/') || lowerFile.includes('/ui/') || lowerFile.includes('/primitives/')) {
return 'atom';
}
if (lowerFile.includes('/molecules/')) {
return 'molecule';
}
if (lowerFile.includes('/organisms/') || lowerFile.includes('/sections/') || lowerFile.includes('/blocks/')) {
return 'organism';
}
if (PAGE_NAME_PATTERNS.test(componentName)) return 'page';
if (ATOM_NAME_PATTERNS.test(componentName)) return 'atom';
if (MOLECULE_NAME_PATTERNS.test(componentName)) return 'molecule';
if (ORGANISM_NAME_PATTERNS.test(componentName)) return 'organism';
if (stackDepthIndex === 0) return 'atom';
if (stackDepthIndex === 1) return 'molecule';
if (stackDepthIndex === 2) return 'organism';
return 'page';
}
function findReactFiberOnElement(el) {
let current = el;
while (current) {
const keys = Object.keys(current);
for (const key of keys) {
if (key.startsWith('__reactFiber$') || key.startsWith('__reactInternalInstance$')) {
return (current)[key];
}
}
current = current.parentElement;
}
return null;
}
function isDOMElement(node) {
if (!node || typeof node !== 'object') return false;
if (typeof HTMLElement !== 'undefined' && node instanceof HTMLElement) return true;
const maybe = node;
return Boolean(maybe.nodeType === 1 && typeof maybe.tagName === 'string');
}
function findDOMNodeForFiber(fiber) {
if (!fiber) return null;
if (isDOMElement(fiber.stateNode)) {
return fiber.stateNode;
}
let node = fiber.child;
while (node) {
if (isDOMElement(node.stateNode)) {
return node.stateNode;
}
if (node.child) {
node = node.child;
} else {
while (node && !node.sibling && node !== fiber) {
node = node.return;
}
if (!node || node === fiber) break;
node = node.sibling;
}
}
return null;
}
function getFiberComponentName(fiber) {
if (!fiber || !fiber.type) return null;
const { type } = fiber;
if (typeof type === 'string') return null;
if (typeof type === 'function') {
return type.displayName || type.name || null;
}
if (typeof type === 'object') {
return (
type.displayName ||
type.render?.displayName ||
type.render?.name ||
type.type?.displayName ||
type.type?.name ||
null
);
}
return null;
}
function isFrameworkInternalComponent(name) {
return /^(Fragment|Suspense|StrictMode|ErrorBoundary|InnerLayoutRouter|OuterLayoutRouter|RedirectBoundary|NotFoundBoundary|LoadingBoundary|RenderFromTemplateContext|ScrollAndFocusHandler|HotReload|AppRouter|ServerRoot|Root|Primitive\.|LayoutRouterContext|TemplateContext|RedirectErrorBoundary|HTTPAccessFallback|InnerScrollAndFocusHandler|ClientPageRoot|ClientSegmentRoot|DevRootHTTPAccessFallbackBoundary|ReactDevOverlay|PathnameContextProviderAdapter)|[A-Za-z]Context$|^Router$/.test(
name
);
}
const KNOWN_EVENT_HANDLERS = [
'onClick',
'onDoubleClick',
'onMouseEnter',
'onMouseLeave',
'onMouseDown',
'onMouseUp',
'onFocus',
'onBlur',
'onKeyDown',
'onKeyUp',
'onChange',
'onInput',
'onSubmit',
'onToggle',
'onSelect',
'onPointerDown',
'onPointerUp',
'onOpenChange',
'onValueChange',
];
function sanitizeComponentProps(
rawProps,
maxDepth = 2,
maxKeys = 25,
seen = new WeakSet()
) {
if (!rawProps || typeof rawProps !== 'object') {
return {};
}
seen.add(rawProps);
const result = {};
let count = 0;
for (const key of Object.keys(rawProps)) {
if (count >= maxKeys) {
result['__truncated__'] = `... (+${Object.keys(rawProps).length - maxKeys} propriedades)`;
break;
}
if (key === '__self' || key === '__source' || key === 'key' || key === 'ref') {
continue;
}
const val = rawProps[key];
if (key === 'children') {
if (typeof val === 'string' || typeof val === 'number') {
result[key] = val;
count++;
} else if (Array.isArray(val)) {
result[key] = `[ReactNode x${val.length}]`;
count++;
} else if (val && typeof val === 'object') {
const elName =
val.type?.displayName ||
val.type?.name ||
(typeof val.type === 'string' ? val.type : 'ReactElement');
result[key] = `[ReactNode: <${elName}>]`;
count++;
}
continue;
}
if (val === null || val === undefined || typeof val === 'boolean' || typeof val === 'number') {
result[key] = val;
count++;
continue;
}
if (typeof val === 'string') {
result[key] = val.length > 200 ? `${val.slice(0, 197)}...` : val;
count++;
continue;
}
if (typeof val === 'function') {
const fnName = val.displayName || val.name || key;
result[key] = `[Function: ${fnName}]`;
count++;
continue;
}
if (typeof val === 'symbol') {
result[key] = val.toString();
count++;
continue;
}
if (typeof window !== 'undefined') {
if (val === window) {
result[key] = '[Window]';
count++;
continue;
}
if (typeof Node !== 'undefined' && val instanceof Node) {
result[key] = `[DOM: <${val.nodeName?.toLowerCase()}>]`;
count++;
continue;
}
}
if (val && typeof val === 'object' && (val.$$typeof || val._isReactElement)) {
const elName =
val.type?.displayName ||
val.type?.name ||
(typeof val.type === 'string' ? val.type : 'ReactElement');
result[key] = `[ReactElement: <${elName}>]`;
count++;
continue;
}
if (typeof val === 'object') {
if (seen.has(val)) {
result[key] = '[Circular]';
count++;
continue;
}
if (maxDepth <= 1) {
result[key] = Array.isArray(val) ? `[Array(${val.length})]` : '[Object]';
count++;
continue;
}
seen.add(val);
if (Array.isArray(val)) {
const mapped = val.slice(0, 8).map((item) => {
if (
item === null ||
item === undefined ||
typeof item === 'boolean' ||
typeof item === 'number'
) {
return item;
}
if (typeof item === 'string') return item.length > 50 ? `${item.slice(0, 47)}...` : item;
if (typeof item === 'function') return `[Function: ${item.name || 'anonymous'}]`;
if (item && typeof item === 'object') {
if (item.$$typeof) return '[ReactElement]';
return '[Object]';
}
return String(item);
});
if (val.length > 8) {
mapped.push(`... (+${val.length - 8} itens)`);
}
result[key] = mapped;
count++;
} else {
result[key] = sanitizeComponentProps(val, maxDepth - 1, 10, seen);
count++;
}
}
}
return result;
}
function extractComponentProps(fiberOrComp) {
if (!fiberOrComp) return {};
const rawProps = fiberOrComp.memoizedProps || fiberOrComp.pendingProps;
if (rawProps && typeof rawProps === 'object') {
return sanitizeComponentProps(rawProps);
}
if (fiberOrComp.props && typeof fiberOrComp.props === 'object') {
return sanitizeComponentProps(fiberOrComp.props);
}
return {};
}
function isServerComponentInfo(o) {
return (
Boolean(o) &&
typeof o === 'object' &&
typeof o.tag !== 'number' &&
typeof o.name === 'string' &&
String(o.env || '').toLowerCase() === 'server'
);
}
function collectServerOwners(fiber, max = 6) {
const owners = [];
const seenNames = new Set();
const seenObjs = new Set();
let o = fiber?._debugOwner;
let guard = 0;
while (o && guard++ < 40 && owners.length < max) {
if (seenObjs.has(o)) break;
seenObjs.add(o);
if (typeof o.tag === 'number') {
o = o._debugOwner;
continue;
}
if (isServerComponentInfo(o) && !seenNames.has(o.name)) {
seenNames.add(o.name);
owners.push(o);
}
o = o.owner;
}
return owners;
}
function detectRSC(fiber, fileName, el) {
const normFile = (fileName || '').toLowerCase();
if (
normFile.includes('.server.') ||
normFile.endsWith('.server.tsx') ||
normFile.endsWith('.server.jsx') ||
normFile.endsWith('.server.js') ||
normFile.endsWith('.server.ts')
) {
return {
isRSC: true,
renderEnv: 'server',
confidence: 'high',
reason: 'Convenção de extensão de arquivo (.server)',
};
}
if (
normFile.includes('.client.') ||
normFile.endsWith('.client.tsx') ||
normFile.endsWith('.client.jsx') ||
normFile.endsWith('.client.js') ||
normFile.endsWith('.client.ts')
) {
return {
isRSC: false,
renderEnv: 'client',
confidence: 'high',
reason: 'Convenção de extensão de arquivo (.client)',
};
}
if (fiber) {
if (fiber.env === 'Server' || fiber.type?.env === 'Server') {
return {
isRSC: true,
renderEnv: 'server',
confidence: 'high',
reason: 'React 19 fiber.env: Server',
};
}
if (fiber.env === 'Client' || fiber.type?.env === 'Client') {
return {
isRSC: false,
renderEnv: 'client',
confidence: 'high',
reason: 'React 19 fiber.env: Client',
};
}
const debugInfo = fiber._debugInfo || fiber.type?._debugInfo;
if (Array.isArray(debugInfo)) {
const ownName = getFiberComponentName(fiber);
const isHost = typeof fiber.type === 'string';
const entries = debugInfo.filter((info) => info && typeof info === 'object' && info.env);
let matched = null;
if (ownName) {
matched = entries.find((info) => info.name === ownName) || null;
} else if (isHost) {
matched = entries.length > 0 ? entries[entries.length - 1] : null;
}
if (matched) {
const envVal = String(matched.env).toLowerCase();
if (envVal === 'server') {
return {
isRSC: true,
renderEnv: 'server',
confidence: 'high',
reason: `React 19 _debugInfo: Server (${matched.name || 'anônimo'})`,
};
}
if (envVal === 'client') {
return {
isRSC: false,
renderEnv: 'client',
confidence: 'high',
reason: `React 19 _debugInfo: Client (${matched.name || 'anônimo'})`,
};
}
}
}
if (typeof fiber.type === 'string' && isServerComponentInfo(fiber._debugOwner)) {
return {
isRSC: true,
renderEnv: 'server',
confidence: 'high',
reason: `React 19 _debugOwner: Server (${fiber._debugOwner.name})`,
};
}
const type = fiber.type;
if (type && typeof type === 'object') {
const typeSymbol = type.$$typeof;
if (
typeSymbol === Symbol.for('react.client.reference') ||
String(typeSymbol).includes('react.client.reference')
) {
return {
isRSC: false,
renderEnv: 'client',
confidence: 'high',
reason: 'Fronteira React Client Reference ("use client")',
};
}
if (
typeSymbol === Symbol.for('react.server.reference') ||
String(typeSymbol).includes('react.server.reference')
) {
return {
isRSC: true,
renderEnv: 'server',
confidence: 'high',
reason: 'Referência de Server Action ("use server")',
};
}
}
if (
typeof type === 'function' &&
(type.constructor?.name === 'AsyncFunction' ||
(type)[Symbol.toStringTag] === 'AsyncFunction')
) {
return {
isRSC: true,
renderEnv: 'server',
confidence: 'high',
reason: 'Função assíncrona (Async Server Component do React 19)',
};
}
if (fiber.memoizedState !== null && fiber.memoizedState !== undefined) {
return {
isRSC: false,
renderEnv: 'client',
confidence: 'high',
reason: 'Possui hooks de estado no cliente (useState / useReducer)',
};
}
const props = fiber.memoizedProps || fiber.pendingProps;
if (props && typeof props === 'object') {
for (const handler of KNOWN_EVENT_HANDLERS) {
if (typeof props[handler] === 'function') {
return {
isRSC: false,
renderEnv: 'client',
confidence: 'high',
reason: `Possui manipulador de eventos cliente (${handler})`,
};
}
}
}
}
if (
!fiber &&
normFile.includes('/app/') &&
(normFile.endsWith('page.tsx') ||
normFile.endsWith('page.jsx') ||
normFile.endsWith('layout.tsx') ||
normFile.endsWith('layout.jsx'))
) {
return {
isRSC: true,
renderEnv: 'server',
confidence: 'medium',
reason: 'Next.js App Router (Página / Layout Server Component por padrão)',
};
}
if (normFile.includes('/pages/')) {
return {
isRSC: false,
renderEnv: 'client',
confidence: 'medium',
reason: 'Next.js Pages Router (SSR clássico / Client)',
};
}
if (
typeof window !== 'undefined' &&
((window).__next_f || (window).__flight_chunks__)
) {
if (normFile.includes('/app/')) {
return {
isRSC: true,
renderEnv: 'server',
confidence: 'medium',
reason: 'Stream RSC do Next.js ativo na pasta /app/',
};
}
}
if (fiber && typeof fiber.type !== 'string') {
return {
isRSC: false,
renderEnv: 'client',
confidence: 'medium',
reason: 'Componente com Fiber no cliente (Server Components não geram Fiber)',
};
}
return {
isRSC: false,
renderEnv: 'client',
confidence: 'low',
reason: 'Componente cliente padrão',
};
}
function extractComponentStack(el, maxFrames = 4) {
const stack = [];
const seenSignatures = new Set();
let domCursor = el;
while (domCursor && stack.length < maxFrames) {
const dataSource =
domCursor.getAttribute('data-ajeito-source') ||
domCursor.getAttribute('data-v-inspector') ||
domCursor.getAttribute('data-astro-source-file') ||
domCursor.getAttribute('data-sentry-source-file');
const dataCompName =
domCursor.getAttribute('data-ajeito-component') ||
domCursor.getAttribute('data-sentry-component') ||
domCursor.getAttribute('data-component');
if (dataSource || dataCompName) {
let fileName = normalizeSourceFilePath(dataSource);
let lineNumber = null;
if (fileName && /:\d+(:\d+)?$/.test(fileName)) {
const parts = fileName.split(':');
fileName = parts[0];
lineNumber = parseInt(parts[1], 10) || null;
}
const compName =
dataCompName ||
(fileName ? fileName.split('/').pop()?.replace(/\.[a-z]+$/i, '') || 'Component' : 'Component');
const sig = `${compName}@${fileName || 'unknown'}`;
if (!seenSignatures.has(sig)) {
seenSignatures.add(sig);
const depth = stack.length;
const rscInfo = detectRSC(null, fileName, domCursor);
stack.push({
componentName: compName,
fileName,
lineNumber,
columnNumber: null,
isDesignSystemPrimitive: isPrimitivePathOrName(fileName, compName),
atomicRole: classifyAtomicRole(fileName, compName, depth),
props: {},
memoizedProps: {},
isServerComponent: rscInfo.isRSC,
renderEnv: rscInfo.renderEnv,
rscReason: rscInfo.reason,
});
}
}
domCursor = domCursor.parentElement;
}
const startFiber = findReactFiberOnElement(el);
const serverOwners = startFiber ? collectServerOwners(startFiber) : [];
const pushServerFrames = () => {
for (const info of serverOwners) {
if (stack.length >= maxFrames) break;
const sig = `${info.name}@server`;
if (seenSignatures.has(sig)) continue;
seenSignatures.add(sig);
let fileName = null;
let lineNumber = null;
let columnNumber = null;
const infoFrame = Array.isArray(info.stack) && Array.isArray(info.stack[0]) ? info.stack[0] : null;
if (infoFrame && typeof infoFrame[1] === 'string') {
fileName = normalizeSourceFilePath(infoFrame[1]);
lineNumber = typeof infoFrame[2] === 'number' ? infoFrame[2] : null;
columnNumber = typeof infoFrame[3] === 'number' ? infoFrame[3] : null;
} else if (info.debugStack && typeof info.debugStack.stack === 'string') {
const parsed = parseReact19DebugStack(info.debugStack.stack);
fileName = parsed.fileName;
lineNumber = parsed.lineNumber;
columnNumber = parsed.columnNumber;
}
const depth = stack.length;
const serverProps = info.props && typeof info.props === 'object' ? sanitizeComponentProps(info.props) : {};
stack.push({
componentName: info.name,
fileName,
lineNumber,
columnNumber,
isDesignSystemPrimitive: isPrimitivePathOrName(fileName, info.name),
atomicRole: classifyAtomicRole(fileName, info.name, depth),
props: serverProps,
memoizedProps: serverProps,
isServerComponent: true,
renderEnv: 'server',
rscReason: `React 19 _debugOwner: Server (${info.name})`,
});
}
};
if (startFiber && isServerComponentInfo(startFiber._debugOwner)) {
pushServerFrames();
}
if (startFiber) {
let curr = startFiber;
while (curr && stack.length < maxFrames) {
const compName = getFiberComponentName(curr);
if (compName && !isFrameworkInternalComponent(compName)) {
let fileName = null;
let lineNumber = null;
let columnNumber = null;
const debugSource = curr._debugSource || curr._debugOwner?._debugSource;
if (debugSource && debugSource.fileName) {
fileName = normalizeSourceFilePath(debugSource.fileName);
lineNumber = typeof debugSource.lineNumber === 'number' ? debugSource.lineNumber : null;
columnNumber = typeof debugSource.columnNumber === 'number' ? debugSource.columnNumber : null;
}
if (!fileName && curr._debugStack && typeof curr._debugStack.stack === 'string') {
const parsed = parseReact19DebugStack(curr._debugStack.stack);
fileName = parsed.fileName;
lineNumber = parsed.lineNumber;
columnNumber = parsed.columnNumber;
}
const sig = `${compName}@${fileName || 'nofilesrc'}`;
if (!seenSignatures.has(sig)) {
seenSignatures.add(sig);
const depth = stack.length;
const sanitizedProps = extractComponentProps(curr);
const rscInfo = detectRSC(curr, fileName, el);
stack.push({
componentName: compName,
fileName,
lineNumber,
columnNumber,
isDesignSystemPrimitive: isPrimitivePathOrName(fileName, compName),
atomicRole: classifyAtomicRole(fileName, compName, depth),
props: sanitizedProps,
memoizedProps: sanitizedProps,
isServerComponent: rscInfo.isRSC,
renderEnv: rscInfo.renderEnv,
rscReason: rscInfo.reason,
});
}
}
curr = curr.return;
}
}
pushServerFrames();
if (stack.length === 0) {
let vueComp;
for (let cursor = el; cursor && !vueComp; cursor = cursor.parentElement) {
const vueEl = cursor;
vueComp = vueEl.__vnode?.ctx ?? vueEl.__vueParentComponent;
}
while (vueComp && stack.length < maxFrames) {
const rawFile = vueComp.type?.__file || null;
const fileName = normalizeSourceFilePath(rawFile);
const compName =
vueComp.type?.name ||
vueComp.type?.__name ||
(fileName ? fileName.split('/').pop()?.replace(/\.vue$/i, '') : null);
if (compName) {
const sig = `${compName}@${fileName || 'vue'}`;
if (!seenSignatures.has(sig)) {
seenSignatures.add(sig);
const depth = stack.length;
const vueProps = extractComponentProps(vueComp);
stack.push({
componentName: compName,
fileName,
lineNumber: null,
columnNumber: null,
isDesignSystemPrimitive: isPrimitivePathOrName(fileName, compName),
atomicRole: classifyAtomicRole(fileName, compName, depth),
props: vueProps,
memoizedProps: vueProps,
isServerComponent: false,
renderEnv: 'client',
rscReason: 'Componente Vue 3 (Client)',
});
}
}
vueComp = vueComp.parent;
}
}
if (stack.length === 0) {
const tag = el.tagName ? el.tagName.toLowerCase() : 'element';
const firstClass = typeof el.className === 'string' && el.className.trim()
? el.className.trim().split(/\s+/).find((c) => !c.startsWith('ajeito-') && /^[a-zA-Z0-9_-]+$/.test(c))
: null;
const fallbackName = el.id
? `#${el.id}`
: firstClass
? `${tag}.${firstClass}`
: tag === 'button'
? 'Button'
: tag;
stack.push({
componentName: fallbackName,
fileName: null,
lineNumber: null,
columnNumber: null,
isDesignSystemPrimitive: tag === 'button' || tag === 'input',
atomicRole: tag === 'button' || tag === 'input' ? 'atom' : 'molecule',
props: {},
memoizedProps: {},
isServerComponent: false,
renderEnv: 'client',
rscReason: 'Elemento HTML sem framework',
});
}
return stack;
}
function getReactComponentHierarchy(el, maxDepth = 6) {
const items = [];
const seenSignatures = new Set();
const startFiber = findReactFiberOnElement(el);
if (startFiber) {
let curr = startFiber;
while (curr && items.length < maxDepth) {
const compName = getFiberComponentName(curr);
if (compName && !isFrameworkInternalComponent(compName)) {
const domEl = findDOMNodeForFiber(curr);
if (domEl && domEl.id !== 'ajeito-root' && !domEl.hasAttribute('data-ajeito-ignore')) {
let fileName = null;
let lineNumber = null;
let columnNumber = null;
const debugSource = curr._debugSource || curr._debugOwner?._debugSource;
if (debugSource && debugSource.fileName) {
fileName = normalizeSourceFilePath(debugSource.fileName);
lineNumber = typeof debugSource.lineNumber === 'number' ? debugSource.lineNumber : null;
columnNumber = typeof debugSource.columnNumber === 'number' ? debugSource.columnNumber : null;
}
if (!fileName && curr._debugStack && typeof curr._debugStack.stack === 'string') {
const parsed = parseReact19DebugStack(curr._debugStack.stack);
fileName = parsed.fileName;
lineNumber = parsed.lineNumber;
columnNumber = parsed.columnNumber;
}
const sig = `${compName}@${domEl === el ? 'current' : domEl.tagName}`;
if (!seenSignatures.has(sig)) {
seenSignatures.add(sig);
const depth = items.length;
items.push({
componentName: compName,
fileName,
lineNumber,
columnNumber,
isDesignSystemPrimitive: isPrimitivePathOrName(fileName, compName),
atomicRole: classifyAtomicRole(fileName, compName, depth),
domElement: domEl,
depthIndex: depth,
});
}
}
}
curr = curr.return;
}
}
if (items.length === 0) {
let domCursor = el;
while (domCursor && items.length < maxDepth) {
const dataCompName =
domCursor.getAttribute('data-ajeito-component') ||
domCursor.getAttribute('data-sentry-component') ||
domCursor.getAttribute('data-component');
const dataSource =
domCursor.getAttribute('data-ajeito-source') ||
domCursor.getAttribute('data-v-inspector') ||
domCursor.getAttribute('data-astro-source-file');
if (dataCompName || dataSource) {
let fileName = normalizeSourceFilePath(dataSource);
let lineNumber = null;
if (fileName && /:\d+(:\d+)?$/.test(fileName)) {
const parts = fileName.split(':');
fileName = parts[0];
lineNumber = parseInt(parts[1], 10) || null;
}
const compName =
dataCompName ||
(fileName ? fileName.split('/').pop()?.replace(/\.[a-z]+$/i, '') || 'Component' : 'Component');
const sig = `${compName}@${domCursor.tagName}`;
if (!seenSignatures.has(sig)) {
seenSignatures.add(sig);
const depth = items.length;
items.push({
componentName: compName,
fileName,
lineNumber,
columnNumber: null,
isDesignSystemPrimitive: isPrimitivePathOrName(fileName, compName),
atomicRole: classifyAtomicRole(fileName, compName, depth),
domElement: domCursor,
depthIndex: depth,
});
}
}
domCursor = domCursor.parentElement;
}
}
return items;
}
function findParentReactComponent(el) {
const hierarchy = getReactComponentHierarchy(el);
for (const item of hierarchy) {
if (item.domElement && item.domElement !== el) {
return item;
}
}
return null;
}
function findChildReactComponent(el) {
const children = Array.from(el.querySelectorAll('*'));
for (const child of children) {
if (isDOMElement(child) && child.id !== 'ajeito-root' && !child.hasAttribute('data-ajeito-ignore')) {
const hierarchy = getReactComponentHierarchy(child);
for (const item of hierarchy) {
if (item.domElement && item.domElement !== el && el.contains(item.domElement)) {
return item;
}
}
}
}
return null;
}
function buildDeterministicSelector(el) {
if (el.id && !el.id.startsWith('radix-') && !el.id.startsWith('headlessui-')) {
return `#${CSS.escape(el.id)}`;
}
const segments = [];
let current = el;
while (current && current !== document.body && segments.length < 5) {
let segment = current.tagName.toLowerCase();
if (current.id && !current.id.startsWith('radix-')) {
segment += `#${CSS.escape(current.id)}`;
segments.unshift(segment);
break;
}
const cleanClasses = Array.from(current.classList)
.filter((c) => /^[a-zA-Z0-9_-]+$/.test(c) && !c.startsWith('ajeito-'))
.slice(0, 2);
if (cleanClasses.length > 0) {
segment += `.${cleanClasses.join('.')}`;
}
const parent = current.parentElement;
if (parent) {
const siblings = Array.from(parent.children).filter(
(child) => child.tagName === current.tagName && child.id !== 'ajeito-root'
);
if (siblings.length > 1) {
const idx = Array.from(parent.children).indexOf(current) + 1;
segment += `:nth-child(${idx})`;
}
}
segments.unshift(segment);
current = parent;
}
return segments.join(' > ');
}
const NATIVE_INTERACTIVE_TAGS = new Set([
'button',
'a',
'input',
'select',
'textarea',
'details',
'summary',
'dialog',
'form',
]);
const INTERACTIVE_ARIA_ROLES = new Set([
'button',
'link',
'tab',
'menuitem',
'menuitemcheckbox',
'menuitemradio',
'checkbox',
'radio',
'switch',
'combobox',
'option',
'dialog',
'alertdialog',
'slider',
'spinbutton',
'searchbox',
'treeitem',
]);
function detectComponentBehaviors(el, startFiber) {
const tagName = el.tagName ? el.tagName.toLowerCase() : '';
const role = el.getAttribute ? el.getAttribute('role')?.toLowerCase() || null : null;
const eventHandlers = [];
const stateAttributes = {};
const detectedStates = [];
const typesSet = new Set();
let hasStateHooks = false;
const isNativeInteractive = NATIVE_INTERACTIVE_TAGS.has(tagName);
const isAriaRoleInteractive = role ? INTERACTIVE_ARIA_ROLES.has(role) : false;
if (isNativeInteractive || isAriaRoleInteractive) {
if (tagName === 'button' || tagName === 'a' || role === 'button' || role === 'link') {
typesSet.add('clickable');
typesSet.add('focusable');
}
if (['input', 'textarea', 'select', 'form'].includes(tagName)) {
typesSet.add('form-control');
typesSet.add('focusable');
}
if (tagName === 'dialog' || role === 'dialog' || role === 'alertdialog') {
typesSet.add('collapsible');
typesSet.add('focusable');
}
if (tagName === 'details' || tagName === 'summary') {
typesSet.add('clickable');
typesSet.add('collapsible');
}
}
const stateAttrNames = [
'data-state',
'data-open',
'data-disabled',
'data-highlighted',
'data-orientation',
'data-active',
'data-expanded',
'aria-expanded',
'aria-selected',
'aria-checked',
'aria-pressed',
'aria-haspopup',
'aria-current',
'aria-disabled',
];
for (const attr of stateAttrNames) {
if (typeof el.getAttribute === 'function') {
const val = el.getAttribute(attr);
if (val !== null && val !== '') {
stateAttributes[attr] = val;
}
}
}
if (stateAttributes['data-state']) {
detectedStates.push(`data-state=${stateAttributes['data-state']}`);
const ds = stateAttributes['data-state'].toLowerCase();
if (ds === 'open' || ds === 'closed') typesSet.add('collapsible');
if (ds === 'checked' || ds === 'unchecked' || ds === 'on' || ds === 'off') typesSet.add('toggleable');
}
if (stateAttributes['data-open'] !== undefined && stateAttributes['data-open'] !== 'false') {
detectedStates.push('data-open');
typesSet.add('collapsible');
}
if (stateAttributes['aria-expanded'] !== undefined) {
detectedStates.push(`aria-expanded=${stateAttributes['aria-expanded']}`);
typesSet.add('collapsible');
}
if (stateAttributes['aria-selected'] !== undefined) {
detectedStates.push(`aria-selected=${stateAttributes['aria-selected']}`);
typesSet.add('toggleable');
}
if (stateAttributes['aria-checked'] !== undefined || stateAttributes['aria-pressed'] !== undefined) {
const val = stateAttributes['aria-checked'] || stateAttributes['aria-pressed'];
detectedStates.push(`checked=${val}`);
typesSet.add('toggleable');
}
if (
stateAttributes['aria-disabled'] === 'true' ||
stateAttributes['data-disabled'] !== undefined ||
(typeof el.hasAttribute === 'function' && el.hasAttribute('disabled'))
) {
detectedStates.push('disabled');
}
const fiber = startFiber || findReactFiberOnElement(el);
let fiberFileName = null;
if (fiber) {
const debugSource = fiber._debugSource || fiber._debugOwner?._debugSource;
if (debugSource && debugSource.fileName) {
fiberFileName = normalizeSourceFilePath(debugSource.fileName);
} else if (fiber._debugStack && typeof fiber._debugStack.stack === 'string') {
fiberFileName = parseReact19DebugStack(fiber._debugStack.stack).fileName;
}
}
const rscInfo = detectRSC(fiber, fiberFileName, el);
const componentProps = fiber ? extractComponentProps(fiber) : {};
if (fiber) {
let curr = fiber;
let depth = 0;
while (curr && depth < 3) {
const props = curr.memoizedProps || curr.pendingProps;
if (props && typeof props === 'object') {
for (const handlerName of KNOWN_EVENT_HANDLERS) {
if (typeof props[handlerName] === 'function' && !eventHandlers.includes(handlerName)) {
eventHandlers.push(handlerName);
}
}
if (props.disabled !== undefined && !detectedStates.includes('disabled')) {
if (props.disabled) detectedStates.push('disabled');
}
if (props.open !== undefined || props.isOpen !== undefined || props.defaultOpen !== undefined) {
typesSet.add('collapsible');
}
}
if (typeof curr.type === 'function' && curr.memoizedState !== null) {
hasStateHooks = true;
typesSet.add('stateful');
}
curr = curr.return;
depth++;
}
}
if (eventHandlers.some((h) => h === 'onClick' || h === 'onPointerDown')) {
typesSet.add('clickable');
}
if (eventHandlers.some((h) => h === 'onMouseEnter' || h === 'onMouseLeave')) {
typesSet.add('hoverable');
}
if (eventHandlers.some((h) => h === 'onFocus' || h === 'onBlur')) {
typesSet.add('focusable');
}
const rawClassString = typeof el.className === 'string' ? el.className : '';
const classTokens = rawClassString.split(/\s+/).filter(Boolean);
const behavioralClasses = classTokens.filter((cls) =>
/^(hover|focus|focus-visible|focus-within|active|disabled|data-\[|group-hover|peer-hover|group-data|aria-expanded|aria-selected):/.test(
cls
) || /^(cursor-pointer|cursor-not-allowed|transition|duration-|ease-|animate-)/.test(cls)
);
const hasHoverClasses = behavioralClasses.some((c) => c.startsWith('hover:') || c.startsWith('group-hover:'));
const hasFocusClasses = behavioralClasses.some((c) => c.startsWith('focus:') || c.startsWith('focus-visible:') || c.startsWith('focus-within:'));
const hasActiveClasses = behavioralClasses.some((c) => c.startsWith('active:'));
const hasDisabledClasses = behavioralClasses.some((c) => c.startsWith('disabled:'));
const hasTransitionClasses = behavioralClasses.some((c) => /^(transition|duration-|ease-|animate-)/.test(c));
if (hasHoverClasses) {
typesSet.add('hoverable');
if (!detectedStates.includes('hover')) detectedStates.push('hover');
}
if (hasFocusClasses) {
typesSet.add('focusable');
if (!detectedStates.includes('focus-visible')) detectedStates.push('focus-visible');
}
if (hasActiveClasses) {
if (!detectedStates.includes('active')) detectedStates.push('active');
}
if (hasDisabledClasses) {
if (!detectedStates.includes('disabled')) detectedStates.push('disabled');
}
if (hasTransitionClasses) {
typesSet.add('animated');
}
const computedCursor =
typeof el.style?.cursor === 'string' && el.style.cursor
? el.style.cursor
: typeof window !== 'undefined' && typeof window.getComputedStyle === 'function'
? window.getComputedStyle(el)?.cursor
: '';
if (computedCursor === 'pointer' || behavioralClasses.includes('cursor-pointer')) {
typesSet.add('clickable');
}
if (el.tabIndex !== undefined && el.tabIndex >= 0) {
typesSet.add('focusable');
}
const types = Array.from(typesSet);
const hasBehaviors =
types.length > 0 ||
eventHandlers.length > 0 ||
detectedStates.length > 0 ||
behavioralClasses.length > 0;
const isInteractive =
types.includes('clickable') ||
types.includes('focusable') ||
types.includes('toggleable') ||
types.includes('collapsible') ||
types.includes('form-control');
const cssImpactNotes = [];
const hoverCls = behavioralClasses.filter((c) => c.startsWith('hover:'));
if (hoverCls.length > 0) {
cssImpactNotes.push(
`Possui regras de :hover (${hoverCls.slice(0, 3).join(', ')}). Ao alterar a cor de fundo ou texto base, certifique-se de harmonizar o hover para não gerar contraste incoerente.`
);
}
const focusCls = behavioralClasses.filter((c) => c.startsWith('focus'));
if (focusCls.length > 0) {
cssImpactNotes.push(
`Possui regras de foco (${focusCls.slice(0, 3).join(', ')}). Mantenha ou ajuste o anel de foco (ring) para conformidade de acessibilidade.`
);
}
const disabledCls = behavioralClasses.filter((c) => c.startsWith('disabled:'));
if (disabledCls.length > 0 || detectedStates.includes('disabled')) {
cssImpactNotes.push(
`Possui regras ou estado :disabled (${disabledCls.slice(0, 3).join(', ') || 'estado desabilitado detectado'}). Ao alterar estilos na base, certifique-se de que o estado desabilitado mantenha opacidade reduzida ou cursor apropriado.`
);
}
const transitionCls = behavioralClasses.filter((c) => /^(transition|duration-|ease-)/.test(c));
if (transitionCls.length > 0) {
cssImpactNotes.push(
`Possui controle de transições (${transitionCls.slice(0, 3).join(', ')}). Animações de estado coordenadas na cascata.`
);
}
if (stateAttributes['data-state'] === 'open' || stateAttributes['aria-expanded'] === 'true' || (stateAttributes['data-open'] !== undefined && stateAttributes['data-open'] !== 'false')) {
const stateLabel = stateAttributes['data-open'] ? 'data-open' : (stateAttributes['data-state'] ? 'data-state=open' : 'aria-expanded=true');
cssImpactNotes.push(
`Elemento atualmente no estado aberto/expandido (${stateLabel}). Modificações visuais podem refletir o estado condicional aberto em vez do container recolhido inicial.`
);
}
if (stateAttributes['data-state'] === 'checked' || stateAttributes['aria-checked'] === 'true') {
const stateLabel = stateAttributes['data-state'] ? 'data-state=checked' : 'aria-checked=true';
cssImpactNotes.push(
`Elemento atualmente marcado/selecionado (${stateLabel}). Mudanças de estilo podem afetar a variante ativa.`
);
}
if (isInteractive && hoverCls.length === 0 && !hasTransitionClasses) {
cssImpactNotes.push(
`Componente interativo sem variante explícita de hover ou transição. Recomenda-se fornecer feedback tátil ou visual.`
);
}
if (rscInfo.isRSC) {
cssImpactNotes.push(
`Componente identificado como React Server Component (RSC). Não possui hooks de estado (useState) nem aceita manipuladores de evento (onClick). Para aplicar alterações visuais, utilize props/classes estáticas no servidor ou extraia um componente filho com 'use client' caso interatividade seja necessária.`
);
}
return {
hasBehaviors,
isInteractive,
types,
eventHandlers,
detectedStates,
stateAttributes,
behavioralClasses,
hasStateHooks,
activeStateTarget: 'default',
cssImpactNotes,
isRSC: rscInfo.isRSC,
renderEnv: rscInfo.renderEnv,
rscReason: rscInfo.reason,
componentProps,
};
}
function detectPreservedChildren(el, startFiber) {
const preserved = [];
if (!el || !el.childNodes) return preserved;
const fiber = startFiber || findReactFiberOnElement(el);
const childNodes = Array.from(el.childNodes);
childNodes.forEach((node, idx) => {
if (node.nodeType === 1 ) {
const childEl = node;
const tag = childEl.tagName.toLowerCase();
const cls = typeof childEl.className === 'string' ? childEl.className : '';
const isFormatOnly = ['strong', 'b', 'em', 'u', 'code', 's', 'del', 'br'].includes(tag);
const isSvg = tag === 'svg' || (typeof SVGElement !== 'undefined' && childEl instanceof SVGElement);
const isIconClass = /\b(icon|lucide|fa-|tabler|heroicon|feather|material-icons)\b/i.test(cls);
const isIconAttr = childEl.getAttribute?.('role') === 'img' || childEl.getAttribute?.('aria-hidden') === 'true';
const isIcon = isSvg || (tag === 'i' && !cls.includes('italic')) || isIconClass || isIconAttr;
const isBadge = /\b(badge|chip|tag|pill|label|status)\b/i.test(cls);
let fiberComponentName;
let childType = 'element';
const childFiber = findReactFiberOnElement(childEl);
if (childFiber) {
const compName = getFiberComponentName(childFiber);
if (compName && !isFrameworkInternalComponent(compName)) {
fiberComponentName = compName;
if (/icon|svg/i.test(compName)) {
childType = 'icon';
} else if (/badge|chip|pill|tag/i.test(compName)) {
childType = 'badge';
}
}
}
if (isIcon) {
childType = 'icon';
} else if (isBadge) {
childType = 'badge';
} else if (isFormatOnly) {
return;
}
const rawOuter = childEl.outerHTML || `<${tag}></${tag}>`;
const snippet = rawOuter.length > 90 ? rawOuter.slice(0, 87) + '...' : rawOuter;
preserved.push({
type: childType,
tagName: tag,
className: cls || undefined,
outerHtmlSnippet: snippet,
fiberComponentName,
index: idx,
});
}
});
if (fiber && preserved.length === 0) {
const props = fiber.memoizedProps || fiber.pendingProps;
if (props && Array.isArray(props.children)) {
props.children.forEach((c, i) => {
if (c && typeof c === 'object' && (c.$$typeof || c.type)) {
const compName = typeof c.type === 'string' ? c.type : (c.type?.name || c.type?.displayName || 'JSXElement');
if (!isFrameworkInternalComponent(compName)) {
preserved.push({
type: /icon/i.test(compName) ? 'icon' : 'element',
tagName: typeof c.type === 'string' ? c.type : 'component',
outerHtmlSnippet: `<${compName} />`,
fiberComponentName: compName,
index: i,
});
}
}
});
}
}
return preserved;
}
function detectInterpolations(el, startFiber) {
const hints = [];
let hasInterpolations = false;
const fiber = startFiber || findReactFiberOnElement(el);
if (fiber) {
let curr = fiber;
let depth = 0;
while (curr && depth < 2) {
const props = curr.memoizedProps || curr.pendingProps;
if (props && typeof props === 'object') {
const children = props.children;
if (Array.isArray(children)) {
for (const child of children) {
if (typeof child === 'number') {
hasInterpolations = true;
hints.push(`Valor numérico interpolado detectado no JSX ({${child}}). Preserve a variável ou estado intacto no código!`);
} else if (child && typeof child === 'object' && !child.$$typeof && !child.type) {
hasInterpolations = true;
hints.push(`Expressão ou objeto dinâmico detectado no JSX. Evite hardcodear valores estáticos!`);
}
}
}
if (props.user || props.count || props.item || props.data) {
hasInterpolations = true;
hints.push(`Componente recebe props dinâmicas de dados. Mantenha as interpolações JSX no código fonte.`);
}
}
curr = curr.return;
depth++;
}
}
const rawText = el?.textContent || '';
const curlyMatches = rawText.match(/\{[^}]+\}/g);
if (curlyMatches) {
hasInterpolations = true;
for (const match of curlyMatches) {
hints.push(`Padrão de interpolação textual JSX detectado: "${match}". Preserve a sintaxe dinâmica no arquivo fonte.`);
}
}
return {
hasInterpolations,
interpolationHints: Array.from(new Set(hints)),
};
}
function extractRichTextTags(el) {
const tags = [];
if (!el || !el.querySelectorAll) return tags;
const formatEls = el.querySelectorAll('strong, b, em, i, u, code, s, del');
formatEls.forEach((item) => {
const rawTag = item.tagName.toLowerCase();
let normTag = 'b';
let tailwindClass = '';
if (rawTag === 'strong' || rawTag === 'b') {
normTag = rawTag;
tailwindClass = 'font-bold';
} else if (rawTag === 'em' || rawTag === 'i') {
normTag = rawTag;
tailwindClass = 'italic';
} else if (rawTag === 'u') {
normTag = 'u';
tailwindClass = 'underline';
} else if (rawTag === 'code') {
normTag = 'code';
tailwindClass = 'font-mono bg-slate-100';
} else if (rawTag === 's' || rawTag === 'del') {
normTag = 's';
tailwindClass = 'line-through';
}
tags.push({
tag: normTag,
text: item.textContent || '',
tailwindClass,
});
});
return tags;
}
const TEXT_PURE_TAGS = new Set([
'H1',
'H2',
'H3',
'H4',
'H5',
'H6',
'P',
'SPAN',
'LABEL',
'B',
'STRONG',
'EM',
'I',
'SMALL',
'SUB',
'SUP',
]);
const LAYOUT_CONTAINER_TAGS = new Set([
'DIV',
'SECTION',
'ARTICLE',
'MAIN',
'ASIDE',
'NAV',
'UL',
'OL',
'FORM',
'CARD',
'HEADER',
'FOOTER',
]);
const INTERACTIVE_CONTROL_TAGS = new Set([
'BUTTON',
'INPUT',
'TEXTAREA',
'SELECT',
]);
const BLOCK_LEVEL_TAGS = new Set([
'DIV',
'SECTION',
'ARTICLE',
'MAIN',
'ASIDE',
'NAV',
'UL',
'OL',
'LI',
'FORM',
'HEADER',
'FOOTER',
'P',
'H1',
'H2',
'H3',
'H4',
'H5',
'H6',
'BLOCKQUOTE',
'TABLE',
'CARD',
]);
function hasBlockLevelChildren(el) {
if (!el) return false;
if (el.children && el.children.length > 0) {
for (let i = 0; i < el.children.length; i++) {
const child = el.children[i];
const childTag = (child.tagName || '').toUpperCase();
if (BLOCK_LEVEL_TAGS.has(childTag)) {
return true;
}
}
}
if (typeof el.querySelector === 'function') {
try {
const blockSelector =
'div, section, article, main, aside, nav, ul, ol, li, form, header, footer, p, h1, h2, h3, h4, h5, h6, table, card';
if (el.querySelector(blockSelector)) {
return true;
}
} catch {
}
}
return false;
}
function hasDirectTextContent(el) {
if (!el) return false;
if (el.childNodes && el.childNodes.length > 0) {
for (let i = 0; i < el.childNodes.length; i++) {
const node = el.childNodes[i];
if (node && (node.nodeType === 3 || (node).nodeType === 'text')) {
const text = (node.textContent || node.nodeValue || '').trim();
if (text.length > 0) {
return true;
}
}
}
}
const textContent = (el.textContent || '').trim();
if (textContent.length > 0) {
if (!el.children || el.children.length === 0) {
return true;
}
if (!hasBlockLevelChildren(el)) {
return true;
}
}
return false;
}
function inferOptimalOpenSections(el, role, activeStateTarget) {
const sections = new Set();
if (!el) {
sections.add('colors');
sections.add('typography');
sections.add('borders');
sections.add('spacing');
return sections;
}
const rawTag = (el.tagName || '').toUpperCase();
const ariaRole =
typeof el.getAttribute === 'function' ? el.getAttribute('role') : (el).role || null;
const isButtonRole = ariaRole === 'button';
if (INTERACTIVE_CONTROL_TAGS.has(rawTag) || isButtonRole) {
sections.add('colors');
sections.add('borders');
sections.add('spacing');
if (rawTag === 'BUTTON' || isButtonRole) {
if (hasDirectTextContent(el)) {
sections.add('typography');
}
}
}
else if (
TEXT_PURE_TAGS.has(rawTag) ||
(rawTag === 'A' && !hasBlockLevelChildren(el))
) {
sections.add('colors');
sections.add('typography');
}
else if (
LAYOUT_CONTAINER_TAGS.has(rawTag) ||
(rawTag === 'A' && hasBlockLevelChildren(el)) ||
role === 'organism' ||
role === 'page'
) {
sections.add('spacing');
sections.add('borders');
sections.add('colors');
}
else {
if (role === 'atom') {
const hasText = (el.textContent || '').trim().length > 0;
if (hasText) {
sections.add('colors');
sections.add('typography');
} else {
sections.add('spacing');
sections.add('borders');
sections.add('colors');
}
} else {
sections.add('spacing');
sections.add('borders');
sections.add('colors');
}
}
const isDisabledAttr =
(typeof el.hasAttribute === 'function' &&
(el.hasAttribute('disabled') || el.getAttribute('aria-disabled') === 'true')) ||
(el).disabled === true;
if (activeStateTarget === 'disabled' || isDisabledAttr) {
sections.add('disabled');
}
return sections;
}
const IFRAME_HIT_STYLE_ID = 'ajeito-iframe-hit-testing';
function shadowRootOf(node) {
if (!node || typeof (node).getRootNode !== 'function') return null;
const root = (node).getRootNode();
if (root && (root).host && (root).nodeType === 11) return root;
return null;
}
function isInsideShadowRoot(el) {
return Boolean(shadowRootOf(el));
}
function composedParentElement(el) {
if (!el) return null;
if (el.parentElement) return el.parentElement;
const root = shadowRootOf(el);
return root ? (root.host) : null;
}
function composedClosest(el, selector) {
let current = el;
let guard = 0;
while (current && guard++ < 64) {
const hit = typeof current.closest === 'function' ? current.closest(selector) : null;
if (hit) return hit;
const root = shadowRootOf(current);
current = root ? root.host : null;
}
return null;
}
function getShadowHostChain(el) {
const chain = [];
let root = shadowRootOf(el);
let guard = 0;
while (root && guard++ < 32) {
chain.unshift(root.host);
root = shadowRootOf(root.host);
}
return chain;
}
function deepElementFromPoint(
doc,
x,
y,
isOpaqueHost = () => false
) {
let el = doc.elementFromPoint(x, y);
let guard = 0;
while (el && guard++ < 32) {
if (isOpaqueHost(el)) break;
const root = (el).shadowRoot;
if (!root || typeof root.elementFromPoint !== 'function') break;
const inner = root.elementFromPoint(x, y);
if (!inner || inner === el) break;
el = inner;
}
return el;
}
function rectContains(r, x, y) {
return x >= r.left && x <= r.right && y >= r.top && y <= r.bottom;
}
function findIframeAtPoint(candidate, x, y) {
if (!candidate) return null;
if (candidate.tagName === 'IFRAME') return candidate;
if (typeof candidate.querySelectorAll !== 'function') return null;
const frames = Array.from(candidate.querySelectorAll('iframe'));
let found = null;
for (const frame of frames) {
if (typeof frame.getBoundingClientRect !== 'function') continue;
const r = frame.getBoundingClientRect();
if (r.width <= 0 || r.height <= 0) continue;
if (rectContains(r, x, y)) found = frame;
}
return found;
}
function setIframeHitTesting(doc, disabledForEdit) {
if (!doc || typeof doc.getElementById !== 'function') return;
const existing = doc.getElementById(IFRAME_HIT_STYLE_ID);
if (!disabledForEdit) {
existing?.remove?.();
return;
}
if (existing || typeof doc.createElement !== 'function') return;
const style = doc.createElement('style');
style.id = IFRAME_HIT_STYLE_ID;
style.setAttribute('data-ajeito-ignore', '');
style.textContent = 'iframe { pointer-events: none !important; }';
(doc.head || doc.documentElement)?.appendChild(style);
}
function iframeIsSameOrigin(frame) {
try {
return Boolean(frame.contentDocument);
} catch {
return false;
}
}
const IFRAME_BOUNDARY_WARNING =
'Iframe selecionado como caixa opaca: só o próprio <iframe> (tamanho, borda, raio, margem) é editável. ' +
'O conteúdo interno não é editável pelo Ajeito; edite a página do frame diretamente.';
const SHADOW_BOUNDARY_WARNING =
'Elemento dentro de Shadow DOM aberto: o selectorPath é relativo à shadow root (veja shadowHostSelectors). ' +
'Classes Tailwind globais podem não alcançar estilos encapsulados; edite o template/CSS do componente.';
function describeSelectionBoundary(
el,
buildSelector = (host) => host.tagName.toLowerCase()
) {
if (!el) return null;
const hosts = getShadowHostChain(el);
const shadowHostSelectors = hosts.length > 0 ? hosts.map((h) => buildSelector(h)) : undefined;
if (el.tagName === 'IFRAME') {
const frame = el;
const src = typeof frame.getAttribute === 'function' ? frame.getAttribute('src') || undefined : undefined;
return {
kind: 'iframe',
sameOrigin: iframeIsSameOrigin(frame),
iframeSrc: src,
contentEditable: false,
...(shadowHostSelectors ? { shadowHostSelectors } : {}),
warning: IFRAME_BOUNDARY_WARNING,
};
}
if (shadowHostSelectors) {
return {
kind: 'shadow-dom',
contentEditable: true,
shadowHostSelectors,
warning: SHADOW_BOUNDARY_WARNING,
};
}
return null;
}
    
const IGNORED_TAGS = new Set([
'HTML',
'HEAD',
'SCRIPT',
'STYLE',
'META',
'LINK',
'NOSCRIPT',
'BR',
'ASTRO-DEV-TOOLBAR',
]);
const CONTROL_SELECTOR = 'button, a, [role="button"], [role="link"]';
class SelectionEngine {
enabled = false;
hoveredElement = null;
selectedElement = null;
selectedElements = [];
cancelTouchTap = null;
lastHandledPointerTime = 0;
lastPointerDownTime = 0;
lastPointerDownTarget = null;
pendingPromote = null;
callbacks;
boundMouseMove;
boundMouseDown;
boundPointerDown;
boundDoubleClick;
boundWheelDrilldown;
constructor(callbacks) {
this.callbacks = callbacks;
this.boundMouseMove = this.handleMouseMove.bind(this);
this.boundMouseDown = this.handleMouseDown.bind(this);
this.boundPointerDown = this.handlePointerDown.bind(this);
this.boundDoubleClick = this.handleDoubleClick.bind(this);
this.boundWheelDrilldown = this.handleWheelDrilldown.bind(this);
}
enable() {
if (this.enabled) return;
this.enabled = true;
setIframeHitTesting(typeof document !== 'undefined' ? document : undefined, true);
window.addEventListener('mousemove', this.boundMouseMove, true);
window.addEventListener('pointerdown', this.boundPointerDown, true);
window.addEventListener('mousedown', this.boundMouseDown, true);
window.addEventListener('dblclick', this.boundDoubleClick, true);
window.addEventListener('wheel', this.boundWheelDrilldown, { capture: true, passive: false });
}
disable() {
if (!this.enabled) return;
this.enabled = false;
setIframeHitTesting(typeof document !== 'undefined' ? document : undefined, false);
window.removeEventListener('mousemove', this.boundMouseMove, true);
window.removeEventListener('pointerdown', this.boundPointerDown, true);
window.removeEventListener('mousedown', this.boundMouseDown, true);
window.removeEventListener('dblclick', this.boundDoubleClick, true);
window.removeEventListener('wheel', this.boundWheelDrilldown, true);
this.cancelPendingPromote();
this.cancelTouchTap?.();
this.cancelTouchTap = null;
this.setHoveredElement(null);
}
getSelectedElement() {
return this.selectedElement;
}
getSelectedElements() {
return [...this.selectedElements];
}
isMultiSelectMode() {
return this.callbacks.isMultiSelectMode?.() ?? false;
}
isElementSelected(el) {
return this.selectedElements.includes(el);
}
getHoveredElement() {
return this.hoveredElement;
}
selectElementProgrammatically(el, isMulti = false) {
if (!el) {
if (typeof document !== 'undefined') {
document.querySelectorAll?.('[data-ajeito-editing-base]').forEach((node) => {
node.removeAttribute('data-ajeito-editing-base');
});
}
this.selectedElement = null;
this.selectedElements = [];
this.callbacks.onSelectChange(null, null, []);
this.callbacks.onMultiSelectChange?.([], null);
return;
}
if (isMulti) {
const idx = this.selectedElements.indexOf(el);
if (idx !== -1) {
this.selectedElements.splice(idx, 1);
this.selectedElement = this.selectedElements[this.selectedElements.length - 1] || null;
} else {
this.selectedElements.push(el);
this.selectedElement = el;
}
} else {
this.selectedElements = [el];
this.selectedElement = el;
}
const listCtx = this.selectedElement ? SelectionEngine.detectListContext(this.selectedElement) : null;
this.callbacks.onSelectChange(this.selectedElement, listCtx, [...this.selectedElements]);
this.callbacks.onMultiSelectChange?.([...this.selectedElements], this.selectedElement);
}
toggleElementSelection(el) {
this.selectElementProgrammatically(el, true);
}
selectMultipleElements(els) {
this.selectedElements = [...els];
this.selectedElement = els[els.length - 1] || null;
const listCtx = this.selectedElement ? SelectionEngine.detectListContext(this.selectedElement) : null;
this.callbacks.onSelectChange(this.selectedElement, listCtx, [...this.selectedElements]);
this.callbacks.onMultiSelectChange?.([...this.selectedElements], this.selectedElement);
}
clearSelection() {
this.cancelTouchTap?.();
this.cancelTouchTap = null;
this.selectElementProgrammatically(null);
}
static getElementHierarchy(el, maxDepth = 6) {
const hierarchy = [el];
let parent = composedParentElement(el);
while (
parent &&
parent !== document.body &&
parent !== document.documentElement &&
hierarchy.length < maxDepth
) {
if (parent.id !== 'ajeito-root' && !parent.hasAttribute('data-ajeito-ignore')) {
const rect = parent.getBoundingClientRect();
if (rect.width > 2 && rect.height > 2) {
hierarchy.push(parent);
}
}
parent = composedParentElement(parent);
}
return hierarchy;
}
selectParentElement() {
const base = this.selectedElement || this.hoveredElement;
if (!base) return null;
let parent = composedParentElement(base);
while (parent && parent !== document.body && parent !== document.documentElement) {
if (parent.id === 'ajeito-root' || parent.hasAttribute('data-ajeito-ignore')) {
parent = composedParentElement(parent);
continue;
}
const rect = parent.getBoundingClientRect();
if (rect.width > 2 && rect.height > 2) {
this.selectElementProgrammatically(parent);
return parent;
}
parent = composedParentElement(parent);
}
return null;
}
selectFirstChildElement() {
const base = this.selectedElement || this.hoveredElement;
if (!base) return null;
for (const child of Array.from(base.children)) {
if (child instanceof HTMLElement && child.id !== 'ajeito-root' && !child.hasAttribute('data-ajeito-ignore')) {
const rect = child.getBoundingClientRect();
if (rect.width > 2 && rect.height > 2) {
this.selectElementProgrammatically(child);
return child;
}
}
}
return null;
}
selectParentComponent() {
const base = this.selectedElement || this.hoveredElement;
if (!base) return null;
const parentComp = findParentReactComponent(base);
if (parentComp && parentComp.domElement) {
this.selectElementProgrammatically(parentComp.domElement);
return parentComp.domElement;
}
return this.selectParentElement();
}
selectChildComponent() {
const base = this.selectedElement || this.hoveredElement;
if (!base) return null;
const childComp = findChildReactComponent(base);
if (childComp && childComp.domElement) {
this.selectElementProgrammatically(childComp.domElement);
return childComp.domElement;
}
return this.selectFirstChildElement();
}
selectParentComponentOrElement() {
const base = this.selectedElement || this.hoveredElement;
if (!base) return null;
const parentComp = findParentReactComponent(base);
if (parentComp && parentComp.domElement && parentComp.domElement !== base) {
this.selectElementProgrammatically(parentComp.domElement);
return {
element: parentComp.domElement,
name: parentComp.componentName,
isComponent: true,
};
}
const parent = this.selectParentElement();
if (parent) {
return {
element: parent,
name: parent.tagName.toLowerCase(),
isComponent: false,
};
}
return null;
}
selectChildComponentOrElement() {
const base = this.selectedElement || this.hoveredElement;
if (!base) return null;
const childComp = findChildReactComponent(base);
if (childComp && childComp.domElement && childComp.domElement !== base) {
this.selectElementProgrammatically(childComp.domElement);
return {
element: childComp.domElement,
name: childComp.componentName,
isComponent: true,
};
}
const child = this.selectFirstChildElement();
if (child) {
return {
element: child,
name: child.tagName.toLowerCase(),
isComponent: false,
};
}
return null;
}
static getReactComponentHierarchy(el, maxDepth = 6) {
return getReactComponentHierarchy(el, maxDepth);
}
static GENERIC_CLASSES = new Set([
'flex', 'grid', 'block', 'inline', 'inline-block', 'inline-flex', 'inline-grid', 'hidden', 'contents',
'flow-root', 'table', 'relative', 'absolute', 'fixed', 'sticky', 'static', 'container',
'active', 'selected', 'current', 'open', 'opened', 'disabled', 'checked', 'expanded', 'collapsed',
'show', 'shown', 'visible', 'hover', 'focus', 'focused', 'highlight', 'highlighted',
]);
static meaningfulClasses(el) {
return Array.from(el.classList).filter(
(c) =>
!SelectionEngine.GENERIC_CLASSES.has(c) &&
!c.includes(':') &&
!c.startsWith('is-') &&
!c.startsWith('has-')
);
}
static sameClassSet(a, b) {
const ac = Array.from(a.classList);
return ac.length === b.classList.length && ac.every((c) => b.classList.contains(c));
}
static detectListContext(el, onMatch) {
const defaultCtx = {
isLikelyListItem: false,
siblingCount: 1,
itemIndex: 0,
listScope: 'all-items',
};
let candidate = el;
for (let depth = 0; depth < 3 && candidate && candidate !== document.body; depth++) {
const parent = candidate.parentElement;
if (!parent) break;
const validChildren = Array.from(parent.children).filter(
(c) => c instanceof HTMLElement && c.id !== 'ajeito-root'
);
if (validChildren.length >= 2) {
const targetTag = candidate.tagName;
const targetClasses = SelectionEngine.meaningfulClasses(candidate);
const matchingSiblings = validChildren.filter((sib) => {
if (sib.tagName !== targetTag) return false;
if (sib === candidate) return true;
if (targetClasses.length > 0) {
return targetClasses.some((c) => sib.classList.contains(c));
}
return SelectionEngine.sameClassSet(candidate, sib);
});
if (matchingSiblings.length >= 2 && matchingSiblings.length >= validChildren.length * 0.6) {
onMatch?.(candidate, matchingSiblings);
return {
isLikelyListItem: true,
siblingCount: matchingSiblings.length,
itemIndex: Math.max(0, matchingSiblings.indexOf(candidate)),
listScope: 'all-items',
};
}
}
candidate = parent;
}
return defaultCtx;
}
resolveTargetElementAtPoint(clientX, clientY, preferControl = true) {
const rawEl = deepElementFromPoint(document, clientX, clientY, SelectionEngine.isOpaqueShadowHost);
if (!rawEl) return null;
if (composedClosest(rawEl, '[data-ajeito-ignore], #ajeito-root, astro-dev-toolbar')) return null;
const frame = SelectionEngine.documentHasIframe() ? findIframeAtPoint(rawEl, clientX, clientY) : null;
if (frame) {
return composedClosest(frame, '[data-ajeito-ignore], #ajeito-root') ? null : frame;
}
if (rawEl.tagName.startsWith('ASTRO-') || IGNORED_TAGS.has(rawEl.tagName)) return null;
const control = preferControl || rawEl instanceof SVGElement ? composedClosest(rawEl, CONTROL_SELECTOR) : null;
if (control instanceof HTMLElement && !(rawEl instanceof HTMLElement && rawEl.isContentEditable) &&
!composedClosest(rawEl, '[contenteditable="true"]')) {
return this.resolveControlTarget(control);
}
if (rawEl instanceof SVGElement) {
let curr = rawEl;
while (curr && !(curr instanceof HTMLElement)) {
curr = composedParentElement(curr);
}
return curr instanceof HTMLElement && curr !== document.body ? curr : null;
}
return rawEl instanceof HTMLElement ? rawEl : null;
}
resolveControlTarget(control) {
const parent = control.parentElement;
if (control.tagName !== 'A' || !parent || parent === this.selectedElement ||
parent === document.body || parent === document.documentElement ||
getComputedStyle(control).position !== 'absolute') return control;
const linkRect = control.getBoundingClientRect();
const parentRect = parent.getBoundingClientRect();
const isStretchedOverlay = parentRect.width > 24 && parentRect.height > 24 &&
Math.abs(linkRect.left - parentRect.left) <= 8 && Math.abs(linkRect.right - parentRect.right) <= 8 &&
Math.abs(linkRect.top - parentRect.top) <= 8 && Math.abs(linkRect.bottom - parentRect.bottom) <= 8;
return isStretchedOverlay ? parent : control;
}
static isOpaqueShadowHost(el) {
return el.id === 'ajeito-root' || (typeof el.hasAttribute === 'function' && el.hasAttribute('data-ajeito-ignore'));
}
static documentHasIframe() {
try {
return typeof document.querySelector === 'function' && document.querySelector('iframe') !== null;
} catch {
return false;
}
}
setHoveredElement(el) {
if (this.hoveredElement === el) return;
this.hoveredElement = el;
this.callbacks.onHoverChange(el);
}
handleMouseMove(e) {
if (!this.enabled) return;
if (EventShield.isEventInsideAjeitoUI(e)) {
this.setHoveredElement(null);
return;
}
const target = this.resolveTargetElementAtPoint(e.clientX, e.clientY);
if (target && (target.isContentEditable || (typeof target.closest === 'function' && target.closest('[contenteditable="true"]')))) {
this.setHoveredElement(null);
return;
}
this.setHoveredElement(target);
}
handlePointerDown(e) {
if (!this.enabled || e.button !== 0 || e.isPrimary === false) return;
if (EventShield.isEventInsideAjeitoUI(e)) return;
this.cancelPendingPromote();
this.cancelTouchTap?.();
this.cancelTouchTap = null;
const target = this.resolveTargetElementAtPoint(e.clientX, e.clientY);
if (!target || target.isContentEditable || target.closest?.('[contenteditable="true"]')) return;
e.preventDefault();
e.stopPropagation();
this.lastHandledPointerTime = Date.now();
if (e.pointerType === 'touch') {
let moved = false;
const movedFromStart = (event) => resolvePressOutcome({
startX: e.clientX, startY: e.clientY, endX: event.clientX, endY: event.clientY,
}) === 'drag';
this.cancelTouchTap = listenForDrag(e.pointerId, (event) => { moved ||= movedFromStart(event); }, (event) => {
this.cancelTouchTap = null;
if (event && !moved && !movedFromStart(event) && target.isConnected) this.selectFromPress(e, target, false);
});
return;
}
this.selectFromPress(e, target, true);
}
selectFromPress(e, target, canDrag) {
const now = Date.now();
const isDoubleClickSequence = isDoublePress(
{ time: this.lastPointerDownTime, target: this.lastPointerDownTarget }, now, target
);
this.lastPointerDownTime = now;
this.lastPointerDownTarget = target;
if (e.shiftKey || this.isMultiSelectMode()) {
this.selectElementProgrammatically(target, true);
return;
}
if (this.selectedElements.length > 1) {
this.selectElementProgrammatically(target, false);
return;
}
if (!isDoubleClickSequence && this.selectedElement && !target.matches?.(CONTROL_SELECTOR) &&
(target === this.selectedElement || this.selectedElement.contains(target))) {
if (canDrag) this.beginPendingPromote(e, target, this.selectedElement);
else if (!this.selectParentElement()) this.selectElementProgrammatically(target, false);
} else {
this.selectElementProgrammatically(target, false);
}
if (canDrag) {
this.callbacks.onPointerDownOnSelection?.(e.clientX, e.clientY, {
shiftKey: e.shiftKey, altKey: e.altKey, pointerId: e.pointerId,
});
}
}
beginPendingPromote(start, target, selected) {
this.cancelPendingPromote();
const onMove = (ev) => {
const pending = this.pendingPromote;
if (!pending || pending.dragged) return;
if (
resolvePressOutcome({
startX: pending.x,
startY: pending.y,
endX: ev.clientX,
endY: ev.clientY,
}) === 'drag'
) {
pending.dragged = true;
}
};
this.pendingPromote = {
x: start.clientX,
y: start.clientY,
target,
selected,
dragged: false,
cleanup: listenForDrag(start.pointerId, onMove, (event) => {
if (event) this.resolvePendingPromote(event.clientX, event.clientY);
else this.cancelPendingPromote();
}),
};
}
resolvePendingPromote(endX, endY) {
const pending = this.pendingPromote;
if (!pending) return;
this.cancelPendingPromote();
if (!this.enabled) return;
const outcome = resolvePressOutcome({
startX: pending.x,
startY: pending.y,
endX,
endY,
});
if (pending.dragged || outcome === 'drag') return;
if (this.selectedElement !== pending.selected) return;
if (!this.selectParentElement()) {
this.selectElementProgrammatically(pending.target, false);
}
}
cancelPendingPromote() {
const pending = this.pendingPromote;
this.pendingPromote = null;
if (pending) pending.cleanup();
}
handleMouseDown(e) {
if (!this.enabled || e.button !== 0) return;
if (EventShield.isEventInsideAjeitoUI(e)) return;
if (Date.now() - this.lastHandledPointerTime < 250) {
return;
}
const target = this.resolveTargetElementAtPoint(e.clientX, e.clientY);
if (target) {
if (target.isContentEditable || (typeof target.closest === 'function' && target.closest('[contenteditable="true"]'))) {
return;
}
e.preventDefault();
e.stopPropagation();
if (e.shiftKey || this.isMultiSelectMode()) {
this.selectElementProgrammatically(target, true);
return;
}
this.selectElementProgrammatically(target, false);
}
}
handleDoubleClick(e) {
if (!this.enabled || this.isMultiSelectMode()) return;
if (EventShield.isEventInsideAjeitoUI(e)) return;
let target = this.selectedElement || this.resolveTargetElementAtPoint(e.clientX, e.clientY);
if (target?.matches?.(CONTROL_SELECTOR)) {
const directTarget = this.resolveTargetElementAtPoint(e.clientX, e.clientY, false);
if (directTarget !== target && SelectionEngine.canEditText(directTarget) &&
composedClosest(directTarget, CONTROL_SELECTOR) === target) {
this.selectElementProgrammatically(directTarget);
target = directTarget;
}
}
if (SelectionEngine.canEditText(target)) {
e.preventDefault();
e.stopPropagation();
this.callbacks.onDoubleClickInlineEdit(target);
}
}
static canEditText(target) {
return Boolean(target && !IGNORED_TAGS.has(target.tagName) &&
!['IMG', 'VIDEO', 'CANVAS', 'HR', 'BR', 'IFRAME', 'AUDIO', 'INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName) &&
(target.textContent || '').trim() &&
(target.children.length <= 6 || Array.from(target.children).every((child) =>
['SVG', 'I', 'SPAN', 'STRONG', 'B', 'EM', 'U', 'CODE', 'SMALL', 'A'].includes(child.tagName.toUpperCase()))));
}
handleWheelDrilldown(e) {
if (!this.enabled || !e.altKey) return;
if (EventShield.isEventInsideAjeitoUI(e)) return;
e.preventDefault();
e.stopPropagation();
if (!this.selectedElement && this.hoveredElement) {
this.selectElementProgrammatically(this.hoveredElement);
}
if (e.deltaY < 0) {
this.selectParentElement();
} else if (e.deltaY > 0) {
this.selectFirstChildElement();
}
}
}
const TAILWIND_PALETTE = {
slate: {
'50': '#f8fafc', '100': '#f1f5f9', '200': '#e2e8f0', '300': '#cbd5e1', '400': '#94a3b8',
'500': '#64748b', '600': '#475569', '700': '#334155', '800': '#1e293b', '900': '#0f172a', '950': '#020617',
},
gray: {
'50': '#f9fafb', '100': '#f3f4f6', '200': '#e5e7eb', '300': '#d1d5db', '400': '#9ca3af',
'500': '#6b7280', '600': '#4b5563', '700': '#374151', '800': '#1f2937', '900': '#111827', '950': '#030712',
},
zinc: {
'50': '#fafafa', '100': '#f4f4f5', '200': '#e4e4e7', '300': '#d4d4d8', '400': '#a1a1aa',
'500': '#71717a', '600': '#52525b', '700': '#3f3f46', '800': '#27272a', '900': '#18181b', '950': '#09090b',
},
neutral: {
'50': '#fafafa', '100': '#f5f5f5', '200': '#e5e5e5', '300': '#d4d4d4', '400': '#a3a3a3',
'500': '#737373', '600': '#525252', '700': '#404040', '800': '#262626', '900': '#171717', '950': '#0a0a0a',
},
stone: {
'50': '#fafaf9', '100': '#f5f5f4', '200': '#e7e5e4', '300': '#d6d3d1', '400': '#a8a29e',
'500': '#78716c', '600': '#57534e', '700': '#44403c', '800': '#292524', '900': '#1c1917', '950': '#0c0a09',
},
red: {
'50': '#fef2f2', '100': '#fee2e2', '200': '#fecaca', '300': '#fca5a5', '400': '#f87171',
'500': '#ef4444', '600': '#dc2626', '700': '#b91c1c', '800': '#991b1b', '900': '#7f1d1d', '950': '#450a0a',
},
orange: {
'50': '#fff7ed', '100': '#ffedd5', '200': '#fed7aa', '300': '#fdba74', '400': '#fb923c',
'500': '#f97316', '600': '#ea580c', '700': '#c2410c', '800': '#9a3412', '900': '#7c2d12', '950': '#431407',
},
amber: {
'50': '#fffbeb', '100': '#fef3c7', '200': '#fde68a', '300': '#fcd34d', '400': '#fbbf24',
'500': '#f59e0b', '600': '#d97706', '700': '#b45309', '800': '#92400e', '900': '#78350f', '950': '#451a03',
},
yellow: {
'50': '#fefce8', '100': '#fef9c3', '200': '#fef08a', '300': '#fde047', '400': '#facc15',
'500': '#eab308', '600': '#ca8a04', '700': '#a16207', '800': '#854d0e', '900': '#713f12', '950': '#422006',
},
lime: {
'50': '#f7fee7', '100': '#ecfccb', '200': '#d9f99d', '300': '#bef264', '400': '#a3e635',
'500': '#84cc16', '600': '#65a30d', '700': '#4d7c0f', '800': '#3f6212', '900': '#365314', '950': '#1a2e05',
},
green: {
'50': '#f0fdf4', '100': '#dcfce7', '200': '#bbf7d0', '300': '#86efac', '400': '#4ade80',
'500': '#22c55e', '600': '#16a34a', '700': '#15803d', '800': '#166534', '900': '#14532d', '950': '#052e16',
},
emerald: {
'50': '#ecfdf5', '100': '#d1fae5', '200': '#a7f3d0', '300': '#6ee7b7', '400': '#34d399',
'500': '#10b981', '600': '#059669', '700': '#047857', '800': '#065f46', '900': '#064e3b', '950': '#022c22',
},
teal: {
'50': '#f0fdfa', '100': '#ccfbf1', '200': '#99f6e4', '300': '#5eead4', '400': '#2dd4bf',
'500': '#14b8a6', '600': '#0d9488', '700': '#0f766e', '800': '#115e59', '900': '#134e4a', '950': '#042f2e',
},
cyan: {
'50': '#ecfeff', '100': '#cffafe', '200': '#a5f3fc', '300': '#67e8f9', '400': '#22d3ee',
'500': '#06b6d4', '600': '#0891b2', '700': '#0e7490', '800': '#155e75', '900': '#164e63', '950': '#083344',
},
sky: {
'50': '#f0f9ff', '100': '#e0f2fe', '200': '#bae6fd', '300': '#7dd3fc', '400': '#38bdf8',
'500': '#0ea5e9', '600': '#0284c7', '700': '#0369a1', '800': '#075985', '900': '#0c4a6e', '950': '#082f49',
},
blue: {
'50': '#eff6ff', '100': '#dbeafe', '200': '#bfdbfe', '300': '#93c5fd', '400': '#60a5fa',
'500': '#3b82f6', '600': '#2563eb', '700': '#1d4ed8', '800': '#1e40af', '900': '#1e3a8a', '950': '#172554',
},
indigo: {
'50': '#eef2ff', '100': '#e0e7ff', '200': '#c7d2fe', '300': '#a5b4fc', '400': '#818cf8',
'500': '#6366f1', '600': '#4f46e5', '700': '#4338ca', '800': '#3730a3', '900': '#312e81', '950': '#1e1b4b',
},
violet: {
'50': '#f5f3ff', '100': '#ede9fe', '200': '#ddd6fe', '300': '#c4b5fd', '400': '#a78bfa',
'500': '#8b5cf6', '600': '#7c3aed', '700': '#6d28d9', '800': '#5b21b6', '900': '#4c1d95', '950': '#2e1065',
},
purple: {
'50': '#faf5ff', '100': '#f3e8ff', '200': '#e9d5ff', '300': '#d8b4fe', '400': '#c084fc',
'500': '#a855f7', '600': '#9333ea', '700': '#7e22ce', '800': '#6b21a8', '900': '#581c87', '950': '#3b0764',
},
fuchsia: {
'50': '#fdf4ff', '100': '#fae8ff', '200': '#f5d0fe', '300': '#f0abfc', '400': '#e879f9',
'500': '#d946ef', '600': '#c026d3', '700': '#a21caf', '800': '#86198f', '900': '#701a75', '950': '#4a044e',
},
pink: {
'50': '#fdf2f8', '100': '#fce7f3', '200': '#fbcfe8', '300': '#f9a8d4', '400': '#f472b6',
'500': '#ec4899', '600': '#db2777', '700': '#be185d', '800': '#9d174d', '900': '#831843', '950': '#500724',
},
rose: {
'50': '#fff1f2', '100': '#ffe4e6', '200': '#fecdd3', '300': '#fda4af', '400': '#fb7185',
'500': '#f43f5e', '600': '#e11d48', '700': '#be123c', '800': '#9f1239', '900': '#881337', '950': '#4c0519',
},
};
const TAILWIND_CUSTOM_SOURCES = {};
let TAILWIND_CUSTOM_COLORS = {};
let TAILWIND_CUSTOM_VERSION = 0;
function tailwindFlattenColorTree(input, prefix, out, depth) {
if (!input || typeof input !== 'object' || Array.isArray(input) || depth > 6) return;
const tree = input;
for (const key of Object.keys(tree)) {
if (key === '__proto__') continue;
const v = tree[key];
const name = key === 'DEFAULT' ? prefix : prefix ? `${prefix}-${key}` : key;
if (typeof v === 'string') {
if (name) out[name] = v;
} else if (v && typeof v === 'object') {
tailwindFlattenColorTree(v, name, out, depth + 1);
}
}
}
function tailwindRebuildCustomColors() {
const merged = {};
for (const source of Object.keys(TAILWIND_CUSTOM_SOURCES).sort()) {
for (const [name, value] of Object.entries(TAILWIND_CUSTOM_SOURCES[source])) {
const rgba = parseCssColorToRgba(value);
const toHex = (n) => (n < 16 ? '0' : '') + n.toString(16);
const hex = rgba && rgba[3] >= 1 ? `#${toHex(rgba[0])}${toHex(rgba[1])}${toHex(rgba[2])}` : null;
merged[name] = { value, hex };
}
}
TAILWIND_CUSTOM_COLORS = merged;
}
function setCustomTailwindColors(source, colors) {
const flat = {};
tailwindFlattenColorTree(colors, '', flat, 0);
const clean = {};
for (const [name, raw] of Object.entries(flat)) {
if (!/^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$/.test(name)) continue;
if (/^(?:white|black|transparent|current|currentcolor|inherit)$/i.test(name)) continue;
const value = String(raw).trim();
if (!value || value.length > 200 || !parseCssColorToRgba(value)) continue;
clean[name] = value;
}
const previous = TAILWIND_CUSTOM_SOURCES[source] || {};
if (JSON.stringify(previous) === JSON.stringify(clean)) return false;
if (Object.keys(clean).length === 0) delete TAILWIND_CUSTOM_SOURCES[source];
else TAILWIND_CUSTOM_SOURCES[source] = clean;
tailwindRebuildCustomColors();
TAILWIND_CUSTOM_VERSION++;
return true;
}
function clearCustomTailwindColors() {
if (Object.keys(TAILWIND_CUSTOM_SOURCES).length === 0) return;
for (const source of Object.keys(TAILWIND_CUSTOM_SOURCES)) delete TAILWIND_CUSTOM_SOURCES[source];
tailwindRebuildCustomColors();
TAILWIND_CUSTOM_VERSION++;
}
function getTailwindCustomVersion() {
return TAILWIND_CUSTOM_VERSION;
}
function getCustomTailwindColors() {
const out = {};
for (const [name, entry] of Object.entries(TAILWIND_CUSTOM_COLORS)) out[name] = entry.hex || entry.value;
return out;
}
const TAILWIND_SPECIAL_TOKEN_SEGMENTS = ['selection', 'caret', 'scrollbar', 'placeholder'];
const TAILWIND_PROPERTY_AFFINITY = {
color: ['text', 'foreground', 'fg', 'ink', 'content', 'heading', 'body'],
backgroundColor: ['bg', 'background', 'surface', 'page', 'card', 'canvas', 'base'],
borderColor: ['border', 'line', 'divider', 'outline', 'stroke'],
};
function findCustomTailwindToken(hex, property) {
const target = String(hex || '').trim().toLowerCase();
if (!target) return null;
const aff = TAILWIND_PROPERTY_AFFINITY;
const own = (property && Object.prototype.hasOwnProperty.call(aff, property) && aff[property]) || null;
const other = (s) => Object.values(aff).some((list) => list !== own && list.includes(s));
let best = null, bestScore = -Infinity;
for (const [name, entry] of Object.entries(TAILWIND_CUSTOM_COLORS)) {
if (entry.hex !== target) continue;
const segs = name.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase().split(/[-._]+/);
if (segs.some((s) => TAILWIND_SPECIAL_TOKEN_SEGMENTS.includes(s))) continue;
if (!own) return name;
const last = segs[segs.length - 1];
const score = (segs.some((s) => own.includes(s)) ? 2 : 0) - (segs.some(other) ? 1 : 0) + (own.includes(last) ? 1 : other(last) ? -2 : 0);
if (score > bestScore) (best = name), (bestScore = score);
}
return best;
}
function getCustomTailwindPalette() {
const out = {};
for (const [name, entry] of Object.entries(TAILWIND_CUSTOM_COLORS)) {
const dash = name.lastIndexOf('-');
if (!entry.hex || dash <= 0 || dash === name.length - 1) continue;
const family = name.slice(0, dash);
if (family === '__proto__') continue;
(out[family] = out[family] || {})[name.slice(dash + 1)] = entry.hex;
}
return out;
}
function getCustomTailwindFlatColors() {
const out = {};
for (const [name, entry] of Object.entries(TAILWIND_CUSTOM_COLORS)) {
const dash = name.lastIndexOf('-');
const inPalette = dash > 0 && dash !== name.length - 1;
if (!entry.hex || inPalette || name === '__proto__') continue;
out[name] = entry.hex;
}
return out;
}
function resolveTailwindColor(name) {
let base = String(name || '').trim();
if (!base) return null;
let alpha = null;
const suffix = base.match(/^(.*?)\/(\d+(?:\.\d+)?|\[[^\]]*\])$/);
if (suffix) {
base = suffix[1];
const rawAlpha = suffix[2];
if (rawAlpha.startsWith('[')) {
const inner = rawAlpha.slice(1, -1).trim();
const n = parseFloat(inner);
if (!/^\d*\.?\d+%?$/.test(inner) || Number.isNaN(n)) return null;
alpha = inner.endsWith('%') ? n / 100 : n;
} else {
alpha = parseFloat(rawAlpha) / 100;
}
alpha = Math.max(0, Math.min(1, alpha));
}
if (!base) return null;
if (base === 'transparent') return 'transparent';
let hex = null;
let literal = null;
if (base === 'white') {
hex = '#ffffff';
} else if (base === 'black') {
hex = '#000000';
} else if (base.startsWith('[') && base.endsWith(']')) {
const raw = base
.slice(1, -1)
.trim()
.replace(/^color:/i, '')
.trim()
.replace(/_/g, ' ');
if (/^#(?:[0-9a-f]{3}|[0-9a-f]{4}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(raw)) {
hex = raw;
} else if (/^(?:rgba?|hsla?|oklch|oklab|lab|lch)\([^()]*\)$/i.test(raw)) {
literal = raw;
} else if (
typeof CSS_NAMED_COLOR_HEX !== 'undefined' &&
/^[a-z]+$/i.test(raw) &&
Object.prototype.hasOwnProperty.call(CSS_NAMED_COLOR_HEX, raw.toLowerCase())
) {
literal = raw.toLowerCase();
} else if (raw.toLowerCase() === 'transparent') {
literal = 'transparent';
} else {
return null;
}
} else {
const custom =
typeof TAILWIND_CUSTOM_COLORS !== 'undefined' && Object.prototype.hasOwnProperty.call(TAILWIND_CUSTOM_COLORS, base)
? TAILWIND_CUSTOM_COLORS[base]
: null;
if (custom) {
if (custom.hex) hex = custom.hex;
else literal = custom.value;
} else {
const m = base.match(/^([a-z]+)-(\d{2,3})$/);
if (!m || !Object.prototype.hasOwnProperty.call(TAILWIND_PALETTE, m[1])) return null;
hex = TAILWIND_PALETTE[m[1]][m[2]] || null;
if (!hex) return null;
}
}
if (alpha === null || alpha >= 1) return hex || literal;
const roundedAlpha = Math.round(alpha * 1000) / 1000;
if (hex) {
const digits = hex.slice(1);
const full = digits.length <= 4 ? digits.split('').map((c) => c + c).join('') : digits;
const r = parseInt(full.slice(0, 2), 16);
const g = parseInt(full.slice(2, 4), 16);
const b = parseInt(full.slice(4, 6), 16);
return `rgba(${r}, ${g}, ${b}, ${roundedAlpha})`;
}
return `color-mix(in srgb, ${literal} ${Math.round(alpha * 10000) / 100}%, transparent)`;
}
const CSS_NAMED_COLOR_HEX = {
aliceblue: 'f0f8ff', antiquewhite: 'faebd7', aqua: '00ffff', aquamarine: '7fffd4', azure: 'f0ffff',
beige: 'f5f5dc', bisque: 'ffe4c4', black: '000000', blanchedalmond: 'ffebcd', blue: '0000ff',
blueviolet: '8a2be2', brown: 'a52a2a', burlywood: 'deb887', cadetblue: '5f9ea0', chartreuse: '7fff00',
chocolate: 'd2691e', coral: 'ff7f50', cornflowerblue: '6495ed', cornsilk: 'fff8dc', crimson: 'dc143c',
cyan: '00ffff', darkblue: '00008b', darkcyan: '008b8b', darkgoldenrod: 'b8860b', darkgray: 'a9a9a9',
darkgreen: '006400', darkgrey: 'a9a9a9', darkkhaki: 'bdb76b', darkmagenta: '8b008b', darkolivegreen: '556b2f',
darkorange: 'ff8c00', darkorchid: '9932cc', darkred: '8b0000', darksalmon: 'e9967a', darkseagreen: '8fbc8f',
darkslateblue: '483d8b', darkslategray: '2f4f4f', darkslategrey: '2f4f4f', darkturquoise: '00ced1',
darkviolet: '9400d3', deeppink: 'ff1493', deepskyblue: '00bfff', dimgray: '696969', dimgrey: '696969',
dodgerblue: '1e90ff', firebrick: 'b22222', floralwhite: 'fffaf0', forestgreen: '228b22', fuchsia: 'ff00ff',
gainsboro: 'dcdcdc', ghostwhite: 'f8f8ff', gold: 'ffd700', goldenrod: 'daa520', gray: '808080',
green: '008000', greenyellow: 'adff2f', grey: '808080', honeydew: 'f0fff0', hotpink: 'ff69b4',
indianred: 'cd5c5c', indigo: '4b0082', ivory: 'fffff0', khaki: 'f0e68c', lavender: 'e6e6fa',
lavenderblush: 'fff0f5', lawngreen: '7cfc00', lemonchiffon: 'fffacd', lightblue: 'add8e6',
lightcoral: 'f08080', lightcyan: 'e0ffff', lightgoldenrodyellow: 'fafad2', lightgray: 'd3d3d3',
lightgreen: '90ee90', lightgrey: 'd3d3d3', lightpink: 'ffb6c1', lightsalmon: 'ffa07a',
lightseagreen: '20b2aa', lightskyblue: '87cefa', lightslategray: '778899', lightslategrey: '778899',
lightsteelblue: 'b0c4de', lightyellow: 'ffffe0', lime: '00ff00', limegreen: '32cd32', linen: 'faf0e6',
magenta: 'ff00ff', maroon: '800000', mediumaquamarine: '66cdaa', mediumblue: '0000cd',
mediumorchid: 'ba55d3', mediumpurple: '9370db', mediumseagreen: '3cb371', mediumslateblue: '7b68ee',
mediumspringgreen: '00fa9a', mediumturquoise: '48d1cc', mediumvioletred: 'c71585', midnightblue: '191970',
mintcream: 'f5fffa', mistyrose: 'ffe4e1', moccasin: 'ffe4b5', navajowhite: 'ffdead', navy: '000080',
oldlace: 'fdf5e6', olive: '808000', olivedrab: '6b8e23', orange: 'ffa500', orangered: 'ff4500',
orchid: 'da70d6', palegoldenrod: 'eee8aa', palegreen: '98fb98', paleturquoise: 'afeeee',
palevioletred: 'db7093', papayawhip: 'ffefd5', peachpuff: 'ffdab9', peru: 'cd853f', pink: 'ffc0cb',
plum: 'dda0dd', powderblue: 'b0e0e6', purple: '800080', rebeccapurple: '663399', red: 'ff0000',
rosybrown: 'bc8f8f', royalblue: '4169e1', saddlebrown: '8b4513', salmon: 'fa8072', sandybrown: 'f4a460',
seagreen: '2e8b57', seashell: 'fff5ee', sienna: 'a0522d', silver: 'c0c0c0', skyblue: '87ceeb',
slateblue: '6a5acd', slategray: '708090', slategrey: '708090', snow: 'fffafa', springgreen: '00ff7f',
steelblue: '4682b4', tan: 'd2b48c', teal: '008080', thistle: 'd8bfd8', tomato: 'ff6347',
turquoise: '40e0d0', violet: 'ee82ee', wheat: 'f5deb3', white: 'ffffff', whitesmoke: 'f5f5f5',
yellow: 'ffff00', yellowgreen: '9acd32',
};
function cssColorToByte(v) {
return Math.max(0, Math.min(255, Math.round(v)));
}
function cssColorClampUnit(v) {
return Math.max(0, Math.min(1, v));
}
function cssColorHexToRgba(hex) {
const m = hex.trim().match(/^#([0-9a-f]{3}|[0-9a-f]{4}|[0-9a-f]{6}|[0-9a-f]{8})$/i);
if (!m) return null;
const digits = m[1];
const full = digits.length <= 4 ? digits.split('').map((c) => c + c).join('') : digits;
const r = parseInt(full.slice(0, 2), 16);
const g = parseInt(full.slice(2, 4), 16);
const b = parseInt(full.slice(4, 6), 16);
const a = full.length === 8 ? parseInt(full.slice(6, 8), 16) / 255 : 1;
return [r, g, b, a];
}
function cssColorSrgbToLinear(c) {
return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
}
function cssColorLinearToSrgb(c) {
const v = Math.max(0, Math.min(1, c));
return v <= 0.0031308 ? 12.92 * v : 1.055 * Math.pow(v, 1 / 2.4) - 0.055;
}
function cssColorLinearToByteTuple(r, g, b) {
return [
cssColorToByte(cssColorLinearToSrgb(r) * 255),
cssColorToByte(cssColorLinearToSrgb(g) * 255),
cssColorToByte(cssColorLinearToSrgb(b) * 255),
];
}
function cssColorOklabToLinear(L, a, b) {
const l = Math.pow(L + 0.3963377774 * a + 0.2158037573 * b, 3);
const m = Math.pow(L - 0.1055613458 * a - 0.0638541728 * b, 3);
const s = Math.pow(L - 0.0894841775 * a - 1.291485548 * b, 3);
return [
4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
-0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
];
}
function cssColorLinearToOklab(r, g, b) {
const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
return [
0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
];
}
function cssColorLabToLinear(L, a, b) {
const fy = (L + 16) / 116;
const fx = fy + a / 500;
const fz = fy - b / 200;
const eps = 216 / 24389;
const kappa = 24389 / 27;
const inv = (t) => (t * t * t > eps ? t * t * t : (116 * t - 16) / kappa);
const x = inv(fx) * 0.96422;
const y = L > kappa * eps ? Math.pow(fy, 3) : L / kappa;
const z = inv(fz) * 0.82521;
return [
3.1338561 * x - 1.6168667 * y - 0.4906146 * z,
-0.9787684 * x + 1.9161415 * y + 0.033454 * z,
0.0719453 * x - 0.2289914 * y + 1.4052427 * z,
];
}
function cssColorHslToRgb(h, s, l) {
const hn = (((h % 360) + 360) % 360) / 360;
const hue = (p, q, t) => {
const tc = t < 0 ? t + 1 : t > 1 ? t - 1 : t;
if (tc < 1 / 6) return p + (q - p) * 6 * tc;
if (tc < 1 / 2) return q;
if (tc < 2 / 3) return p + (q - p) * (2 / 3 - tc) * 6;
return p;
};
const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
const p = 2 * l - q;
return [
cssColorToByte(hue(p, q, hn + 1 / 3) * 255),
cssColorToByte(hue(p, q, hn) * 255),
cssColorToByte(hue(p, q, hn - 1 / 3) * 255),
];
}
function cssColorNumber(token, pctScale) {
if (token === undefined) return null;
const t = token.trim().toLowerCase();
if (t === 'none') return 0;
if (!/^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?%?$/.test(t)) return null;
const n = parseFloat(t);
if (Number.isNaN(n)) return null;
return t.endsWith('%') ? (n / 100) * pctScale : n;
}
function cssColorHue(token) {
if (token === undefined) return null;
const t = token.trim().toLowerCase();
if (t === 'none') return 0;
if (!/^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?(?:deg|grad|rad|turn)?$/.test(t)) return null;
const n = parseFloat(t);
if (Number.isNaN(n)) return null;
if (t.endsWith('turn')) return n * 360;
if (t.endsWith('grad')) return n * 0.9;
if (t.endsWith('rad')) return (n * 180) / Math.PI;
return n;
}
function cssColorAlpha(token) {
if (token === undefined) return 1;
const n = cssColorNumber(token, 1);
return n === null ? null : cssColorClampUnit(n);
}
function cssColorSplitArgs(body) {
const slash = body.lastIndexOf('/');
if (slash >= 0) {
return {
parts: body.slice(0, slash).split(/[\s,]+/).filter(Boolean),
alpha: body.slice(slash + 1).trim(),
};
}
const parts = body.split(/[\s,]+/).filter(Boolean);
if (parts.length === 4 && body.includes(',')) return { parts: parts.slice(0, 3), alpha: parts[3] };
return { parts, alpha: undefined };
}
function cssColorSplitTopLevel(body) {
const out = [];
let depth = 0;
let current = '';
for (const ch of body) {
if (ch === '(') depth++;
if (ch === ')') depth--;
if (ch === ',' && depth === 0) {
out.push(current.trim());
current = '';
} else {
current += ch;
}
}
if (current.trim()) out.push(current.trim());
return out;
}
function cssColorMix(body) {
const args = cssColorSplitTopLevel(body);
if (args.length !== 3) return null;
const spaceMatch = args[0].toLowerCase().match(/^in\s+([a-z0-9-]+)/);
if (!spaceMatch) return null;
const space = spaceMatch[1];
if (space !== 'srgb' && space !== 'srgb-linear' && space !== 'oklab') return null;
const parsed = [];
for (const arg of [args[1], args[2]]) {
let colorText = arg.trim();
let pct = null;
const tail = colorText.match(/\s+(\d+(?:\.\d+)?)%$/);
const head = colorText.match(/^(\d+(?:\.\d+)?)%\s+/);
if (tail) {
pct = parseFloat(tail[1]);
colorText = colorText.slice(0, tail.index).trim();
} else if (head) {
pct = parseFloat(head[1]);
colorText = colorText.slice(head[0].length).trim();
}
const color = parseCssColorToRgba(colorText);
if (!color) return null;
parsed.push({ color, pct });
}
let p1 = parsed[0].pct;
let p2 = parsed[1].pct;
if (p1 === null && p2 === null) {
p1 = 50;
p2 = 50;
} else if (p1 === null) {
p1 = 100 - (p2);
} else if (p2 === null) {
p2 = 100 - p1;
}
const sum = p1 + (p2);
if (sum <= 0) return null;
const w1 = p1 / sum;
const w2 = (p2) / sum;
const alphaScale = Math.min(1, sum / 100);
const toSpace = (c) => {
const lin = [
cssColorSrgbToLinear(c[0] / 255),
cssColorSrgbToLinear(c[1] / 255),
cssColorSrgbToLinear(c[2] / 255),
];
if (space === 'srgb') return [c[0] / 255, c[1] / 255, c[2] / 255];
if (space === 'srgb-linear') return lin;
return cssColorLinearToOklab(lin[0], lin[1], lin[2]);
};
const c1 = toSpace(parsed[0].color);
const c2 = toSpace(parsed[1].color);
const a1 = parsed[0].color[3] * w1;
const a2 = parsed[1].color[3] * w2;
const alpha = a1 + a2;
if (alpha <= 0) return [0, 0, 0, 0];
const mix = [0, 1, 2].map((i) => (c1[i] * a1 + c2[i] * a2) / alpha);
let rgb;
if (space === 'srgb') {
rgb = [cssColorToByte(mix[0] * 255), cssColorToByte(mix[1] * 255), cssColorToByte(mix[2] * 255)];
} else if (space === 'srgb-linear') {
rgb = cssColorLinearToByteTuple(mix[0], mix[1], mix[2]);
} else {
const lin = cssColorOklabToLinear(mix[0], mix[1], mix[2]);
rgb = cssColorLinearToByteTuple(lin[0], lin[1], lin[2]);
}
return [rgb[0], rgb[1], rgb[2], cssColorClampUnit(alpha * alphaScale)];
}
function parseCssColorToRgba(cssColor) {
if (!cssColor) return null;
const s = String(cssColor).trim().toLowerCase();
if (!s) return null;
if (s === 'transparent') return [0, 0, 0, 0];
if (s.startsWith('#')) return cssColorHexToRgba(s);
if (Object.prototype.hasOwnProperty.call(CSS_NAMED_COLOR_HEX, s)) {
return cssColorHexToRgba(`#${CSS_NAMED_COLOR_HEX[s]}`);
}
const fn = s.match(/^([a-z-]+)\(([\s\S]*)\)$/);
if (!fn) return null;
const name = fn[1];
const body = fn[2].trim();
if (name === 'color-mix') return cssColorMix(body);
if (body.includes('(')) return null;
const { parts, alpha: alphaToken } =
name === 'color'
? {
parts: (body.split('/')[0] || '').split(/\s+/).filter(Boolean),
alpha: body.includes('/') ? body.slice(body.lastIndexOf('/') + 1).trim() : undefined,
}
: cssColorSplitArgs(body);
const a = cssColorAlpha(alphaToken);
if (a === null) return null;
if (name === 'rgb' || name === 'rgba') {
if (parts.length !== 3) return null;
const ch = parts.map((p) => cssColorNumber(p, 255));
if (ch.some((v) => v === null)) return null;
return [cssColorToByte(ch[0]), cssColorToByte(ch[1]), cssColorToByte(ch[2]), a];
}
if (name === 'hsl' || name === 'hsla') {
if (parts.length !== 3) return null;
const h = cssColorHue(parts[0]);
const sat = cssColorNumber(parts[1], 100);
const light = cssColorNumber(parts[2], 100);
if (h === null || sat === null || light === null) return null;
const [r, g, b] = cssColorHslToRgb(h, cssColorClampUnit(sat / 100), cssColorClampUnit(light / 100));
return [r, g, b, a];
}
if (name === 'oklab' || name === 'oklch') {
if (parts.length !== 3) return null;
const L = cssColorNumber(parts[0], 1);
if (L === null) return null;
let A;
let B;
if (name === 'oklab') {
A = cssColorNumber(parts[1], 0.4);
B = cssColorNumber(parts[2], 0.4);
} else {
const C = cssColorNumber(parts[1], 0.4);
const H = cssColorHue(parts[2]);
if (C === null || H === null) return null;
A = C * Math.cos((H * Math.PI) / 180);
B = C * Math.sin((H * Math.PI) / 180);
}
if (A === null || B === null) return null;
const lin = cssColorOklabToLinear(L, A, B);
const [r, g, b] = cssColorLinearToByteTuple(lin[0], lin[1], lin[2]);
return [r, g, b, a];
}
if (name === 'lab' || name === 'lch') {
if (parts.length !== 3) return null;
const L = cssColorNumber(parts[0], 100);
if (L === null) return null;
let A;
let B;
if (name === 'lab') {
A = cssColorNumber(parts[1], 125);
B = cssColorNumber(parts[2], 125);
} else {
const C = cssColorNumber(parts[1], 150);
const H = cssColorHue(parts[2]);
if (C === null || H === null) return null;
A = C * Math.cos((H * Math.PI) / 180);
B = C * Math.sin((H * Math.PI) / 180);
}
if (A === null || B === null) return null;
const lin = cssColorLabToLinear(L, A, B);
const [r, g, b] = cssColorLinearToByteTuple(lin[0], lin[1], lin[2]);
return [r, g, b, a];
}
if (name === 'color') {
const space = parts[0];
if (parts.length !== 4) return null;
const c = [1, 2, 3].map((i) => cssColorNumber(parts[i], 1));
if (c.some((v) => v === null)) return null;
const [c0, c1, c2] = c;
if (space === 'srgb') {
return [
cssColorToByte(c0 * 255),
cssColorToByte(c1 * 255),
cssColorToByte(c2 * 255),
a,
];
}
if (space === 'srgb-linear') {
const [r, g, b] = cssColorLinearToByteTuple(c0, c1, c2);
return [r, g, b, a];
}
if (space === 'display-p3') {
const lr = cssColorSrgbToLinear(c0);
const lg = cssColorSrgbToLinear(c1);
const lb = cssColorSrgbToLinear(c2);
const [r, g, b] = cssColorLinearToByteTuple(
1.2249401 * lr - 0.2249404 * lg,
-0.0420569 * lr + 1.0420571 * lg,
-0.0196376 * lr - 0.0786361 * lg + 1.0982735 * lb
);
return [r, g, b, a];
}
return null;
}
return null;
}
function parseCssColorToRgb(cssColor, ignoreTransparent = false) {
const c = parseCssColorToRgba(cssColor);
if (!c) return null;
const [r, g, b, a] = c;
if (ignoreTransparent) {
return a < 0.1 ? null : [r, g, b];
}
if (a >= 1) return [r, g, b];
return [
Math.round(r * a + 255 * (1 - a)),
Math.round(g * a + 255 * (1 - a)),
Math.round(b * a + 255 * (1 - a)),
];
}
function compositeLayers(layers) {
if (!layers || layers.length === 0) return null;
let out = [255, 255, 255];
for (let i = layers.length - 1; i >= 0; i--) {
const [r, g, b, alpha] = layers[i];
const numeric = Number(alpha);
const a = Number.isNaN(numeric) ? 0 : Math.max(0, Math.min(1, numeric));
out = [
Math.round(r * a + out[0] * (1 - a)),
Math.round(g * a + out[1] * (1 - a)),
Math.round(b * a + out[2] * (1 - a)),
];
}
return out;
}
function buildPreviewCss(
record,
id,
activeTarget,
isEditing,
toValue = (_prop, diff) => (diff && diff.after) || ''
) {
const diffs = record && record.cascadeDiffs ? record.cascadeDiffs : {};
const safeValue = (value) => {
let depth = 0;
let quote = '';
for (let i = 0; i < value.length; i++) {
const ch = value[i];
if (ch === '\\') {
i++;
continue;
}
if (quote) {
if (ch === quote) quote = '';
continue;
}
if (ch === '"' || ch === "'") quote = ch;
else if (ch === '(') depth++;
else if (ch === ')') {
depth--;
if (depth < 0) return false;
} else if (ch === '{' || ch === '}') return false;
else if (ch === ';' && depth === 0) return false;
}
return depth === 0 && !quote;
};
const declarations = (branch) => {
const emitted = {};
const out = [];
for (const [p, d] of Object.entries(branch)) {
const prop = p.replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`);
if (!/^-{0,2}[a-z][a-z0-9-]*$/.test(prop)) continue;
const value = String(toValue(p, d) ?? '').trim();
if (!value || !safeValue(value)) continue;
emitted[p] = true;
out.push(`${prop}: ${value} !important;`);
}
return { css: out.join(' '), emitted };
};
const withBgImageReset = (branch) => {
const { css, emitted } = declarations(branch);
if (!css) return null;
const reset = emitted.backgroundColor && !emitted.backgroundImage ? ' background-image: none !important;' : '';
return `${css}${reset}`;
};
const wanted = (state) => !isEditing || activeTarget === state;
const present = (state) => {
const branch = diffs[state];
return branch && Object.keys(branch).length > 0 ? branch : null;
};
const rules = [];
const hover = present('hover');
const hoverBody = hover && wanted('hover') ? withBgImageReset(hover) : null;
if (hoverBody) {
rules.push(`[data-ajeito-id="${id}"]:not([data-ajeito-editing-base="true"]):hover { ${hoverBody} }`);
}
const focus = present('focus');
const focusBody = focus && wanted('focus') ? withBgImageReset(focus) : null;
if (focusBody) {
rules.push(`[data-ajeito-id="${id}"]:focus, [data-ajeito-id="${id}"]:focus-visible { ${focusBody} }`);
}
const active = present('active');
const activeBody = active && wanted('active') ? withBgImageReset(active) : null;
if (activeBody) {
rules.push(`[data-ajeito-id="${id}"]:active { ${activeBody} }`);
}
const disabled = present('disabled');
const disabledBody = disabled && wanted('disabled') ? withBgImageReset(disabled) : null;
if (disabledBody) {
rules.push(
`[data-ajeito-id="${id}"]:disabled, [data-ajeito-id="${id}"][disabled], [data-ajeito-id="${id}"][aria-disabled="true"], [data-ajeito-id="${id}"][data-disabled] { ${disabledBody} }`
);
}
return rules.join('\n');
}
class SessionStoreContrast {
static computeElementContrast(el, customFgHex, customBgHex) {
const style = el?.style;
if (!style || typeof style.setProperty !== 'function' || typeof style.cssText !== 'string') {
return SessionStoreContrast.computeElementContrastNow(el, customFgHex, customBgHex);
}
const savedCssText = style.cssText;
try {
style.setProperty('transition', 'none', 'important');
return SessionStoreContrast.computeElementContrastNow(el, customFgHex, customBgHex);
} finally {
style.cssText = savedCssText;
}
}
static computeElementContrastNow(el, customFgHex, customBgHex) {
const computed = window.getComputedStyle(el);
const fgRgb =
(customFgHex ? SessionStoreContrast.parseCssColorToRgb(customFgHex) : null) ||
SessionStoreContrast.parseCssColorToRgb(computed.color) || [15, 23, 42];
const fgHex = SessionStoreContrast.rgbToHex(fgRgb[0], fgRgb[1], fgRgb[2]);
const sampling = SessionStoreContrast.resolveBackgroundSampling(el, customBgHex);
const lumFg = SessionStoreContrast.relativeLuminance(fgRgb[0], fgRgb[1], fgRgb[2]);
let minRatio = Infinity;
let maxRatio = -Infinity;
let worstBgHex = sampling.primaryHex;
for (const bgHex of sampling.sampledBackgrounds) {
const bgRgb = SessionStoreContrast.parseCssColorToRgb(bgHex) || [255, 255, 255];
const lumBg = SessionStoreContrast.relativeLuminance(bgRgb[0], bgRgb[1], bgRgb[2]);
const brightest = Math.max(lumFg, lumBg);
const darkest = Math.min(lumFg, lumBg);
const ratio = (brightest + 0.05) / (darkest + 0.05);
if (ratio < minRatio) {
minRatio = ratio;
worstBgHex = bgHex;
}
if (ratio > maxRatio) {
maxRatio = ratio;
}
}
if (minRatio === Infinity) {
minRatio = 1.0;
maxRatio = 1.0;
}
const fontSizePx = parseFloat(computed.fontSize || '16');
const fontWeight = parseInt(computed.fontWeight || '400', 10);
const isLargeText = fontSizePx >= 24 || (fontSizePx >= 18.66 && fontWeight >= 700);
let wcagLevel = 'FAIL';
if (minRatio >= 7.0) {
wcagLevel = 'AAA';
} else if (minRatio >= 4.5) {
wcagLevel = 'AA';
} else if (minRatio >= 3.0 && isLargeText) {
wcagLevel = 'AA-Large';
}
const autoFixResult = SessionStoreContrast.calculateAutoFixColor(
fgHex,
sampling.sampledBackgrounds,
4.5,
isLargeText
);
const reportedMin = Math.floor(minRatio * 100) / 100;
return {
foregroundHex: fgHex,
backgroundHex: worstBgHex,
contrastRatio: reportedMin,
wcagLevel,
isLargeText,
backgroundType: sampling.backgroundType,
sampledBackgrounds: sampling.sampledBackgrounds,
minContrastRatio: reportedMin,
maxContrastRatio: Math.floor(maxRatio * 100) / 100,
worstBackgroundHex: worstBgHex,
autoFixHex: autoFixResult.autoFixHex,
canAutoFix: minRatio < 4.5 && autoFixResult.achievedRatio >= 4.5,
};
}
static resolveBackgroundSampling(el, customBgHex) {
if (customBgHex) {
const hex = customBgHex.startsWith('#') ? customBgHex : `#${customBgHex}`;
return {
backgroundType: 'solid',
primaryHex: hex,
sampledBackgrounds: [hex],
worstBackgroundHex: hex,
};
}
let curr = el;
let foundGradientStr = null;
let foundImageUrl = null;
let foundImageEl = null;
let foundSolidRgb = null;
let foundGradientEl = null;
while (curr) {
if (typeof window !== 'undefined' && window.getComputedStyle) {
const comp = window.getComputedStyle(curr);
const bgImg = comp.backgroundImage || '';
if (bgImg && bgImg !== 'none') {
if (/gradient/i.test(bgImg)) {
if (!foundGradientStr) {
foundGradientStr = bgImg;
foundGradientEl = curr;
}
} else if (/url\(/i.test(bgImg)) {
if (!foundImageUrl) foundImageUrl = bgImg;
}
}
if (!foundImageEl && curr.querySelector) {
const img = curr.querySelector('img, picture');
if (img && img instanceof HTMLElement && img !== el && !img.contains(el)) {
try {
const imgRect = img.getBoundingClientRect();
const elRect = el.getBoundingClientRect();
if (
imgRect.width > 20 &&
imgRect.height > 20 &&
elRect.left >= imgRect.left - 10 &&
elRect.right <= imgRect.right + 10 &&
elRect.top >= imgRect.top - 10 &&
elRect.bottom <= imgRect.bottom + 10
) {
foundImageEl = img;
}
} catch {
}
}
}
if (!foundSolidRgb) {
const parsed = SessionStoreContrast.parseCssColorToRgb(comp.backgroundColor, true);
if (parsed) foundSolidRgb = parsed;
}
if (foundGradientStr || foundImageUrl || foundImageEl) {
break;
}
const ownRgba = parseCssColorToRgba(comp.backgroundColor || '');
if (ownRgba && ownRgba[3] >= 1) {
break;
}
}
curr = curr.parentElement;
}
if (foundGradientStr) {
const backdrop = foundGradientEl
? SessionStoreContrast.compositeSolidBackground(foundGradientEl) || [255, 255, 255]
: null;
const extractedRgb = SessionStoreContrast.extractColorsFromCssString(foundGradientStr, backdrop);
if (extractedRgb.length > 0) {
const hexList = Array.from(
new Set(extractedRgb.map((c) => SessionStoreContrast.rgbToHex(c[0], c[1], c[2])))
);
return {
backgroundType: 'gradient',
primaryHex: hexList[0],
sampledBackgrounds: hexList,
worstBackgroundHex: hexList[0],
gradientCss: foundGradientStr,
};
}
}
if (foundImageUrl || foundImageEl) {
const sampledRgb = SessionStoreContrast.sampleImageBackground(foundImageEl || el);
const hexList = sampledRgb.map((c) => SessionStoreContrast.rgbToHex(c[0], c[1], c[2]));
if (hexList.length === 0) {
const fallbackHex = foundSolidRgb
? SessionStoreContrast.rgbToHex(foundSolidRgb[0], foundSolidRgb[1], foundSolidRgb[2])
: '#1e293b';
hexList.push(fallbackHex);
}
return {
backgroundType: 'image',
primaryHex: hexList[0],
sampledBackgrounds: Array.from(new Set(hexList)),
worstBackgroundHex: hexList[0],
};
}
const composited = SessionStoreContrast.compositeSolidBackground(el);
const solidRgb = composited || foundSolidRgb;
const solidHex = solidRgb
? SessionStoreContrast.rgbToHex(solidRgb[0], solidRgb[1], solidRgb[2])
: '#ffffff';
return {
backgroundType: 'solid',
primaryHex: solidHex,
sampledBackgrounds: [solidHex],
worstBackgroundHex: solidHex,
};
}
static compositeSolidBackground(el, ownColor) {
if (typeof window === 'undefined' || !window.getComputedStyle) return null;
const layers = [];
let curr = el;
let useOwnColor = Boolean(ownColor);
while (curr) {
const bg = useOwnColor ? String(ownColor) : window.getComputedStyle(curr).backgroundColor || '';
useOwnColor = false;
const c = parseCssColorToRgba(bg);
if (c && c[3] > 0) {
layers.push([c[0], c[1], c[2], Math.min(1, c[3])]);
if (c[3] >= 1) break;
}
curr = curr.parentElement;
}
return compositeLayers(layers);
}
static sampleImageBackground(imgOrEl, textRect) {
if (typeof document === 'undefined') return [];
try {
const img =
imgOrEl instanceof HTMLImageElement
? imgOrEl
: (imgOrEl.querySelector('img'));
if (img && img.complete && img.naturalWidth > 0) {
const canvas = document.createElement('canvas');
canvas.width = 64;
canvas.height = 64;
const ctx = canvas.getContext('2d', { willReadFrequently: true });
if (ctx) {
ctx.drawImage(img, 0, 0, 64, 64);
const coords = [
[8, 8],
[56, 8],
[32, 32],
[8, 56],
[56, 56],
];
const samples = [];
for (const [x, y] of coords) {
const px = ctx.getImageData(x, y, 1, 1).data;
if (px[3] > 20) {
samples.push([px[0], px[1], px[2]]);
}
}
if (samples.length > 0) return samples;
}
}
} catch {
}
return [];
}
static extractColorsFromCssString(cssStr, backdrop) {
if (!cssStr) return [];
const colors = [];
const rgbRegex = /rgba?\(\s*\d+\s*[,\s]+\s*\d+\s*[,\s]+\s*\d+(?:\s*[,/\s]+\s*[\d.]+%?\s*)?\)/gi;
let rgbMatch;
while ((rgbMatch = rgbRegex.exec(cssStr)) !== null) {
if (backdrop) {
const m = rgbMatch[0].match(/rgba?\(\s*(\d+)[,\s]+(\d+)[,\s]+(\d+)(?:[,/\s]+([\d.]+%?))?\s*\)/i);
if (m && m[4] !== undefined) {
const alpha = m[4].endsWith('%') ? parseFloat(m[4]) / 100 : parseFloat(m[4]);
if (Number.isFinite(alpha) && alpha < 1) {
const a = Math.max(0, alpha);
colors.push([
Math.round(parseInt(m[1], 10) * a + backdrop[0] * (1 - a)),
Math.round(parseInt(m[2], 10) * a + backdrop[1] * (1 - a)),
Math.round(parseInt(m[3], 10) * a + backdrop[2] * (1 - a)),
]);
continue;
}
}
}
const parsed = SessionStoreContrast.parseCssColorToRgb(rgbMatch[0]);
if (parsed) colors.push(parsed);
}
const hexRegex = /#(?:[0-9a-fA-F]{3,8})\b/g;
let hexM;
while ((hexM = hexRegex.exec(cssStr)) !== null) {
const parsed = SessionStoreContrast.parseCssColorToRgb(hexM[0]);
if (parsed) colors.push(parsed);
}
const hslRegex = /hsla?\(\s*[\d.]+\s*(?:deg)?[,\s]+[\d.]+%[,\s]+[\d.]+(?:%|\s*[,/\s]+[\d.]+%?)?\)/gi;
let hslM;
while ((hslM = hslRegex.exec(cssStr)) !== null) {
const parsed = SessionStoreContrast.parseCssColorToRgb(hslM[0]);
if (parsed) colors.push(parsed);
}
if (colors.length >= 2) {
const interpolated = [];
for (let i = 0; i < colors.length - 1; i++) {
const c1 = colors[i];
const c2 = colors[i + 1];
interpolated.push(c1);
interpolated.push([
Math.round((c1[0] + c2[0]) / 2),
Math.round((c1[1] + c2[1]) / 2),
Math.round((c1[2] + c2[2]) / 2),
]);
}
interpolated.push(colors[colors.length - 1]);
return interpolated;
}
return colors;
}
static calculateAutoFixColor(fgHex, backgroundHexes, targetRatio = 4.5, isLargeText = false) {
const bgList = Array.isArray(backgroundHexes) ? backgroundHexes : [backgroundHexes];
const safeBgList = bgList.length > 0 ? bgList : ['#ffffff'];
const bgRgbList = safeBgList.map((bg) => {
return SessionStoreContrast.parseCssColorToRgb(bg) || [255, 255, 255];
});
const fgRgb = SessionStoreContrast.parseCssColorToRgb(fgHex) || [15, 23, 42];
const [h, s, origL] = SessionStoreContrast.rgbToHsl(fgRgb[0], fgRgb[1], fgRgb[2]);
const evalContrastAgainstAll = (testRgb) => {
const lumFg = SessionStoreContrast.relativeLuminance(testRgb[0], testRgb[1], testRgb[2]);
let minRatio = Infinity;
let worstHex = safeBgList[0];
for (let i = 0; i < bgRgbList.length; i++) {
const bgRgb = bgRgbList[i];
const lumBg = SessionStoreContrast.relativeLuminance(bgRgb[0], bgRgb[1], bgRgb[2]);
const brightest = Math.max(lumFg, lumBg);
const darkest = Math.min(lumFg, lumBg);
const ratio = (brightest + 0.05) / (darkest + 0.05);
if (ratio < minRatio) {
minRatio = ratio;
worstHex = safeBgList[i];
}
}
return { minRatio, worstHex };
};
const currentEval = evalContrastAgainstAll(fgRgb);
if (currentEval.minRatio >= targetRatio) {
return {
autoFixHex: fgHex,
targetRatio,
achievedRatio: currentEval.minRatio,
worstBackgroundHex: currentEval.worstHex,
};
}
const avgBgLum =
bgRgbList.reduce((acc, c) => acc + SessionStoreContrast.relativeLuminance(c[0], c[1], c[2]), 0) /
bgRgbList.length;
let bestDarkenL = null;
let bestDarkenRatio = 0;
for (let l = origL; l >= 0; l--) {
const rgb = SessionStoreContrast.hslToRgb(h, s, l);
const { minRatio } = evalContrastAgainstAll(rgb);
if (minRatio >= targetRatio) {
bestDarkenL = l;
bestDarkenRatio = minRatio;
break;
}
}
let bestLightenL = null;
let bestLightenRatio = 0;
for (let l = origL; l <= 100; l++) {
const rgb = SessionStoreContrast.hslToRgb(h, s, l);
const { minRatio } = evalContrastAgainstAll(rgb);
if (minRatio >= targetRatio) {
bestLightenL = l;
bestLightenRatio = minRatio;
break;
}
}
let chosenRgb = null;
if (avgBgLum >= 0.179) {
if (bestDarkenL !== null) {
chosenRgb = SessionStoreContrast.hslToRgb(h, s, bestDarkenL);
} else if (bestLightenL !== null) {
chosenRgb = SessionStoreContrast.hslToRgb(h, s, bestLightenL);
}
} else {
if (bestLightenL !== null) {
chosenRgb = SessionStoreContrast.hslToRgb(h, s, bestLightenL);
} else if (bestDarkenL !== null) {
chosenRgb = SessionStoreContrast.hslToRgb(h, s, bestDarkenL);
}
}
if (!chosenRgb) {
const blackEval = evalContrastAgainstAll([0, 0, 0]);
const whiteEval = evalContrastAgainstAll([255, 255, 255]);
chosenRgb = blackEval.minRatio >= whiteEval.minRatio ? [0, 0, 0] : [255, 255, 255];
}
const finalEval = evalContrastAgainstAll(chosenRgb);
const autoFixHex = SessionStoreContrast.rgbToHex(chosenRgb[0], chosenRgb[1], chosenRgb[2]);
return {
autoFixHex,
targetRatio,
achievedRatio: finalEval.minRatio,
worstBackgroundHex: finalEval.worstHex,
};
}
static rgbToHsl(r, g, b) {
const rn = r / 255;
const gn = g / 255;
const bn = b / 255;
const max = Math.max(rn, gn, bn);
const min = Math.min(rn, gn, bn);
let h = 0;
let s = 0;
const l = (max + min) / 2;
if (max !== min) {
const d = max - min;
s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
switch (max) {
case rn:
h = ((gn - bn) / d + (gn < bn ? 6 : 0)) * 60;
break;
case gn:
h = ((bn - rn) / d + 2) * 60;
break;
case bn:
h = ((rn - gn) / d + 4) * 60;
break;
}
}
return [Math.round(h), Math.round(s * 100), Math.round(l * 100)];
}
static hslToRgb(h, s, l) {
const hn = (((h % 360) + 360) % 360) / 360;
const sn = Math.max(0, Math.min(100, s)) / 100;
const ln = Math.max(0, Math.min(100, l)) / 100;
if (sn === 0) {
const val = Math.round(ln * 255);
return [val, val, val];
}
const hue2rgb = (p, q, t) => {
let tc = t;
if (tc < 0) tc += 1;
if (tc > 1) tc -= 1;
if (tc < 1 / 6) return p + (q - p) * 6 * tc;
if (tc < 1 / 2) return q;
if (tc < 2 / 3) return p + (q - p) * (2 / 3 - tc) * 6;
return p;
};
const q = ln < 0.5 ? ln * (1 + sn) : ln + sn - ln * sn;
const p = 2 * ln - q;
const r = Math.round(hue2rgb(p, q, hn + 1 / 3) * 255);
const g = Math.round(hue2rgb(p, q, hn) * 255);
const b = Math.round(hue2rgb(p, q, hn - 1 / 3) * 255);
return [r, g, b];
}
static resolveEffectiveBackgroundRgb(el) {
let curr = el;
while (curr) {
const bg = window.getComputedStyle(curr).backgroundColor;
const parsed = SessionStoreContrast.parseCssColorToRgb(bg, true);
if (parsed) return parsed;
curr = curr.parentElement;
}
return [255, 255, 255];
}
static parseCssColorToRgb(cssColor, ignoreTransparent = false) {
return parseCssColorToRgb(cssColor, ignoreTransparent);
}
static parseCssColorToRgba(cssColor) {
return parseCssColorToRgba(cssColor);
}
static rgbToHex(r, g, b) {
const toHex = (n) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0');
return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}
static relativeLuminance(r, g, b) {
const [rs, gs, bs] = [r, g, b].map((c) => {
const s = c / 255;
return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
});
return 0.2126 * rs + 0.7152 * gs + 0.0722 * bs;
}
}
const TAILWIND_FONT_STACKS = {
sans: 'ui-sans-serif, system-ui, sans-serif, "Apple Color Emoji", "Segoe UI Emoji", "Segoe UI Symbol", "Noto Color Emoji"',
serif: 'ui-serif, Georgia, Cambria, "Times New Roman", Times, serif',
mono: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace',
};
function tailwindNormalizeFontStack(value) {
return String(value || '')
.replace(/["']/g, '')
.replace(/\s*,\s*/g, ',')
.replace(/\s+/g, ' ')
.trim()
.toLowerCase();
}
function tailwindFontStackKey(value) {
const v = tailwindNormalizeFontStack(value);
if (!v) return null;
if (v === 'ui-sans-serif,system-ui,sans-serif') return 'sans';
for (const key of Object.keys(TAILWIND_FONT_STACKS)) {
if (tailwindNormalizeFontStack(TAILWIND_FONT_STACKS[key]) === v) return key;
}
return null;
}
function tailwindFontArbitrary(value) {
return String(value || '')
.trim()
.replace(/\s*,\s*/g, ',')
.replace(/_/g, '\\_')
.replace(/\s+/g, '_');
}
function tailwindDecodeArbitrary(inner) {
return String(inner || '')
.replace(/\\_/g, '\uE000')
.replace(/_/g, ' ')
.replace(/\uE000/g, '_')
.trim();
}
class SessionStoreTailwind extends SessionStoreContrast {
static isNonGridPixelValue(val) {
const match = val.trim().match(/^(-?\d+(?:\.\d+)?)px$/);
if (!match) return false;
const num = parseFloat(match[1]);
if (num === 0 || num === 1 || num === 2) return false;
return num % 4 !== 0;
}
static getTailwindPalette() {
const custom = getCustomTailwindPalette();
if (Object.keys(custom).length === 0) return TAILWIND_PALETTE;
const merged = {};
for (const [family, shades] of Object.entries(TAILWIND_PALETTE)) merged[family] = { ...shades };
for (const [family, shades] of Object.entries(custom)) {
merged[family] = { ...(merged[family] || {}), ...shades };
}
return merged;
}
static getCustomTailwindColors() {
return getCustomTailwindColors();
}
static getCustomTailwindFlatColors() {
return getCustomTailwindFlatColors();
}
static resolveTailwindColor(name) {
return resolveTailwindColor(name);
}
static findTailwindToken(hex, property) {
if (!hex) return null;
const lower = hex.toLowerCase().trim();
if (lower === '#ffffff') return { family: 'base', shade: 'white', token: 'white', hex: '#ffffff' };
if (lower === '#000000') return { family: 'base', shade: 'black', token: 'black', hex: '#000000' };
const customToken = findCustomTailwindToken(lower, property);
if (customToken) {
const dash = customToken.lastIndexOf('-');
return {
family: dash > 0 ? customToken.slice(0, dash) : customToken,
shade: dash > 0 ? customToken.slice(dash + 1) : 'DEFAULT',
token: customToken,
hex: lower,
};
}
for (const [family, shades] of Object.entries(TAILWIND_PALETTE)) {
for (const [shade, h] of Object.entries(shades)) {
if (h.toLowerCase() === lower) {
return { family, shade, token: `${family}-${shade}`, hex: h };
}
}
}
return null;
}
static generateTailwindColorDatalistHtml(id = 'ajeito-tailwind-palette') {
const options = [
'<option value="#ffffff">white</option>',
'<option value="#000000">black</option>',
];
for (const [family, shades] of Object.entries(TAILWIND_PALETTE)) {
for (const [shade, hex] of Object.entries(shades)) {
options.push(`<option value="${hex}">${family}-${shade}</option>`);
}
}
for (const [name, value] of Object.entries(getCustomTailwindColors())) {
if (/^#[0-9a-f]{6}$/.test(value)) options.push(`<option value="${value}">${name}</option>`);
}
return `<datalist id="${id}">${options.join('')}</datalist>`;
}
static parseTailwindUtility(utility) {
const u = utility.trim();
if (u.startsWith('bg-')) {
const col = resolveTailwindColor(u.slice(3));
if (col) return { backgroundColor: col };
}
if (u.startsWith('text-')) {
const rest = u.slice(5);
const fontSizes = {
xs: '12px',
sm: '14px',
base: '16px',
lg: '18px',
xl: '20px',
'2xl': '24px',
'3xl': '30px',
'4xl': '36px',
};
if (fontSizes[rest]) {
return { fontSize: fontSizes[rest] };
}
const sizeArbitrary = rest.match(/^\[(\d+)px\]$/);
if (sizeArbitrary) {
return { fontSize: `${sizeArbitrary[1]}px` };
}
const col = resolveTailwindColor(rest);
if (col) return { color: col };
}
if (u.startsWith('font-')) {
const rest = u.slice(5);
const weights = {
thin: '100',
extralight: '200',
light: '300',
normal: '400',
medium: '500',
semibold: '600',
bold: '700',
extrabold: '800',
black: '900',
};
if (weights[rest]) return { fontWeight: weights[rest] };
const arb = rest.match(/^\[(\d+)\]$/);
if (arb) return { fontWeight: arb[1] };
const weightHint = rest.match(/^\[weight:(\d+)\]$/);
if (weightHint) return { fontWeight: weightHint[1] };
if (rest === 'sans' || rest === 'serif' || rest === 'mono') {
return { fontFamily: TAILWIND_FONT_STACKS[rest] };
}
const famVar = rest.match(/^\((?:family-name:)?(--[\w-]+)\)$/);
if (famVar) return { fontFamily: `var(${famVar[1]})` };
const famArb = rest.match(/^\[([^\]]+)\]$/);
if (famArb) {
const hint = famArb[1].match(/^([a-z-]+):(.*)$/);
if (hint && hint[1] !== 'family-name' && hint[1] !== 'family') return null;
const decoded = tailwindDecodeArbitrary(hint ? hint[2] : famArb[1]);
if (decoded) return { fontFamily: decoded };
}
}
if (u.startsWith('border-')) {
const rest = u.slice(7);
const widths = {
'0': '0px',
'2': '2px',
'4': '4px',
'8': '8px',
};
if (widths[rest]) return { borderWidth: widths[rest] };
const arbWidth = rest.match(/^\[(\d+)px\]$/);
if (arbWidth) return { borderWidth: `${arbWidth[1]}px` };
const styles = ['solid', 'dashed', 'dotted', 'double', 'none'];
if (styles.includes(rest)) return { borderStyle: rest };
const col = resolveTailwindColor(rest);
if (col) return { borderColor: col };
} else if (u === 'border') {
return { borderWidth: '1px' };
}
if (u.startsWith('rounded-')) {
const rest = u.slice(8);
const radii = {
none: '0px',
sm: '2px',
md: '6px',
lg: '8px',
xl: '12px',
'2xl': '16px',
'3xl': '24px',
full: '9999px',
};
if (radii[rest]) return { borderRadius: radii[rest] };
const arb = rest.match(/^\[(\d+)px\]$/);
if (arb) return { borderRadius: `${arb[1]}px` };
} else if (u === 'rounded') {
return { borderRadius: '4px' };
}
if (u.startsWith('p-')) {
const rest = u.slice(2);
const scale = {
'0': '0px',
'1': '4px',
'2': '8px',
'3': '12px',
'4': '16px',
'5': '20px',
'6': '24px',
'8': '32px',
'10': '40px',
'12': '48px',
};
if (scale[rest]) return { padding: scale[rest], paddingTop: scale[rest] };
const arb = rest.match(/^\[(\d+)px\]$/);
if (arb) return { padding: `${arb[1]}px`, paddingTop: `${arb[1]}px` };
}
if (u.startsWith('gap-')) {
const rest = u.slice(4);
const scale = {
'0': '0px',
'1': '4px',
'2': '8px',
'3': '12px',
'4': '16px',
'6': '24px',
'8': '32px',
};
if (scale[rest]) return { gap: scale[rest] };
const arb = rest.match(/^\[(\d+)px\]$/);
if (arb) return { gap: `${arb[1]}px` };
}
if (u.startsWith('opacity-')) {
const rest = u.slice(8);
const opacities = {
'0': '0',
'25': '0.25',
'50': '0.5',
'60': '0.6',
'75': '0.75',
'80': '0.8',
'100': '1',
};
if (opacities[rest]) return { opacity: opacities[rest] };
const arb = rest.match(/^\[([0-9.]+)\]$/);
if (arb) return { opacity: arb[1] };
}
if (u.startsWith('cursor-')) {
const rest = u.slice(7);
return { cursor: rest };
}
if (u.startsWith('transition-')) {
const rest = u.slice(11);
return { transitionProperty: rest };
} else if (u === 'transition') {
return { transitionProperty: 'all' };
}
if (u.startsWith('duration-')) {
const rest = u.slice(9);
if (/^\d+$/.test(rest)) return { transitionDuration: `${rest}ms` };
const arb = rest.match(/^\[(\d+)ms\]$/);
if (arb) return { transitionDuration: `${arb[1]}ms` };
}
if (u.startsWith('ease-')) {
const rest = u.slice(5);
return { transitionTimingFunction: rest === 'in-out' ? 'ease-in-out' : (rest === 'in' ? 'ease-in' : (rest === 'out' ? 'ease-out' : rest)) };
}
return null;
}
static splitTailwindToken(token) {
const raw = String(token || '').trim();
const segments = [];
let depth = 0;
let start = 0;
for (let i = 0; i < raw.length; i++) {
const ch = raw[i];
if (ch === '\\') {
i++;
} else if (ch === '[' || ch === '(') {
depth++;
} else if ((ch === ']' || ch === ')') && depth > 0) {
depth--;
} else if (ch === ':' && depth === 0) {
segments.push(raw.slice(start, i));
start = i + 1;
}
}
let utility = raw.slice(start);
const variants = segments.filter(Boolean);
let important = false;
if (utility.startsWith('!')) {
important = true;
utility = utility.slice(1);
}
if (utility.endsWith('!')) {
important = true;
utility = utility.slice(0, -1);
}
if (variants.length > 0 && variants[0].startsWith('!')) {
important = true;
variants[0] = variants[0].slice(1);
}
return { variants, utility, important };
}
static isImportantTailwindIntent(intent) {
return intent ? SessionStoreTailwind.splitTailwindToken(intent).important : false;
}
static markTailwindImportant(intent) {
const parts = SessionStoreTailwind.splitTailwindToken(intent);
if (parts.important) return intent;
return [...parts.variants, `!${parts.utility}`].join(':');
}
static preloadExistingClasses(el, record) {
const rawClass = typeof el.className === 'string' ? el.className : '';
if (!rawClass.trim()) return;
record.cascadeDiffs = record.cascadeDiffs || {
default: {},
hover: {},
focus: {},
active: {},
open: {},
disabled: {},
};
const stateVariants = {
hover: ['hover', 1],
'focus-within': ['focus', 1],
focus: ['focus', 2],
'focus-visible': ['focus', 3],
active: ['active', 1],
disabled: ['disabled', 1],
'data-[state=open]': ['open', 1],
'data-[state=active]': ['open', 1],
'aria-expanded': ['open', 1],
};
const seen = {};
const tokens = rawClass.split(/\s+/).filter(Boolean);
for (const token of tokens) {
const parts = SessionStoreTailwind.splitTailwindToken(token);
if (parts.variants.length > 1) continue;
let stateTarget = 'default';
let rank = 0;
if (parts.variants.length === 1) {
const mapped = Object.prototype.hasOwnProperty.call(stateVariants, parts.variants[0])
? stateVariants[parts.variants[0]]
: null;
if (!mapped) continue;
stateTarget = mapped[0];
rank = mapped[1];
}
record.cascadeDiffs[stateTarget] = record.cascadeDiffs[stateTarget] || {};
const parsed = SessionStoreTailwind.parseTailwindUtility(parts.utility);
if (parsed) {
for (const [prop, val] of Object.entries(parsed)) {
const current = record.cascadeDiffs[stateTarget][prop];
if (current && !current.isPreloaded) continue;
const key = `${stateTarget}|${prop}`;
const previous = seen[key];
if (previous && (previous.important ? !parts.important || previous.rank > rank : !parts.important && previous.rank > rank)) {
continue;
}
seen[key] = { important: parts.important, rank };
record.cascadeDiffs[stateTarget][prop] = {
before: val,
after: val,
tailwindIntent: token,
stateTarget: stateTarget !== 'default' ? stateTarget : undefined,
inheritedFromBase: false,
isPreloaded: true,
};
}
}
}
}
static inferTailwindIntent(cssProperty, value, stateTarget = 'default', options = {}) {
let baseIntent;
if (cssProperty === 'flexWrap' || cssProperty === 'justifyContent' || cssProperty === 'alignItems' || cssProperty === 'alignContent') {
const flexLayoutIntents = {
flexWrap: { nowrap: 'flex-nowrap', wrap: 'flex-wrap', 'wrap-reverse': 'flex-wrap-reverse' },
justifyContent: {
normal: '[justify-content:normal]',
'flex-start': 'justify-start',
center: 'justify-center',
'flex-end': 'justify-end',
'space-between': 'justify-between',
'space-around': 'justify-around',
'space-evenly': 'justify-evenly',
},
alignItems: {
normal: '[align-items:normal]',
'flex-start': 'items-start',
center: 'items-center',
'flex-end': 'items-end',
stretch: 'items-stretch',
baseline: 'items-baseline',
},
alignContent: {
normal: '[align-content:normal]',
'flex-start': 'content-start',
center: 'content-center',
'flex-end': 'content-end',
'space-between': 'content-between',
'space-around': 'content-around',
'space-evenly': 'content-evenly',
stretch: 'content-stretch',
},
};
const intents = flexLayoutIntents[cssProperty];
const key = value.trim();
if (Object.hasOwn(intents, key)) baseIntent = intents[key];
}
if (cssProperty === 'gridTemplateColumns' || cssProperty === 'gridTemplateRows') {
const v = value.trim();
const utility = cssProperty === 'gridTemplateColumns' ? 'grid-cols' : 'grid-rows';
const tracks = /^repeat\(\s*([1-9]\d*)\s*,\s*minmax\(\s*0\s*,\s*1fr\s*\)\s*\)$/i.exec(v);
if (tracks) baseIntent = `${utility}-${tracks[1]}`;
else if (v === 'none' || v === 'subgrid') baseIntent = `${utility}-${v}`;
else baseIntent = `${utility}-[${v.replace(/_/g, '\\_').replace(/\s+/g, '_')}]`;
} else if (cssProperty === 'gridColumn') {
const v = value.trim();
if (v === '1 / -1' || v === 'full' || v === '1/-1') {
baseIntent = 'col-span-full';
} else if (v === 'auto' || v === 'span 1') {
baseIntent = v === 'auto' ? 'col-auto' : 'col-span-1';
} else {
const m = v.match(/^span\s+(\d+)(?:\s*\/\s*span\s+\1)?$/);
if (m) {
baseIntent = `col-span-${m[1]}`;
} else {
baseIntent = `col-[${v.replace(/\s+/g, '_')}]`;
}
}
} else if (cssProperty === 'gridRow') {
const v = value.trim();
if (v === '1 / -1' || v === 'full' || v === '1/-1') {
baseIntent = 'row-span-full';
} else if (v === 'auto' || v === 'span 1') {
baseIntent = v === 'auto' ? 'row-auto' : 'row-span-1';
} else {
const m = v.match(/^span\s+(\d+)(?:\s*\/\s*span\s+\1)?$/);
if (m) {
baseIntent = `row-span-${m[1]}`;
} else {
baseIntent = `row-[${v.replace(/\s+/g, '_')}]`;
}
}
}
const trimmedVal = value.trim().toLowerCase();
const dimensionPrefixes = {
width: 'w', height: 'h', minWidth: 'min-w', minHeight: 'min-h', maxWidth: 'max-w', maxHeight: 'max-h',
};
const dimensionPrefix = dimensionPrefixes[cssProperty];
if (dimensionPrefix) {
const simpleSizing = { 'fit-content': 'fit', '100%': 'full' };
const keywords = ['stretch', 'auto', 'none'];
if (simpleSizing[trimmedVal]) baseIntent = `${dimensionPrefix}-${simpleSizing[trimmedVal]}`;
else if (keywords.includes(trimmedVal) || /^\d+(?:\.\d+)?(?:%|rem|em|ch|vw|vh|vmin|vmax)$/.test(trimmedVal)) {
baseIntent = `${dimensionPrefix}-[${trimmedVal}]`;
}
}
if (!baseIntent && (trimmedVal === 'auto' || trimmedVal === '0 auto')) {
if (cssProperty === 'marginLeft') baseIntent = 'ml-auto';
else if (cssProperty === 'marginRight') baseIntent = 'mr-auto';
else if (cssProperty === 'marginTop') baseIntent = 'mt-auto';
else if (cssProperty === 'marginBottom') baseIntent = 'mb-auto';
else if (cssProperty === 'margin') baseIntent = trimmedVal === '0 auto' ? 'mx-auto' : 'm-auto';
}
const numMatch = value.trim().match(/^(\d+(?:\.\d+)?)px$/);
if (!baseIntent && numMatch) {
const px = parseFloat(numMatch[1]);
const scaleUnit = px / 4;
const isScale = Number.isInteger(scaleUnit);
const prefixMap = {
padding: 'p',
paddingTop: 'pt',
paddingRight: 'pr',
paddingBottom: 'pb',
paddingLeft: 'pl',
margin: 'm',
marginTop: 'mt',
marginRight: 'mr',
marginBottom: 'mb',
marginLeft: 'ml',
gap: 'gap',
columnGap: 'gap-x',
rowGap: 'gap-y',
...dimensionPrefixes,
};
const cornerPropMap = {
borderTopLeftRadius: 'rounded-tl',
borderTopRightRadius: 'rounded-tr',
borderBottomRightRadius: 'rounded-br',
borderBottomLeftRadius: 'rounded-bl',
};
if (cornerPropMap[cssProperty]) {
const prefix = cornerPropMap[cssProperty];
const cornerMap = {
0: `${prefix}-none`,
2: `${prefix}-sm`,
4: `${prefix}`,
6: `${prefix}-md`,
8: `${prefix}-lg`,
12: `${prefix}-xl`,
16: `${prefix}-2xl`,
24: `${prefix}-3xl`,
};
if (px >= 9990 || px >= 48) baseIntent = `${prefix}-full`;
else if (cornerMap[px]) baseIntent = cornerMap[px];
else baseIntent = `${prefix}-[${px}px]`;
} else if (cssProperty === 'borderRadius') {
const radiusMap = {
0: 'rounded-none',
2: 'rounded-sm',
4: 'rounded',
6: 'rounded-md',
8: 'rounded-lg',
12: 'rounded-xl',
16: 'rounded-2xl',
24: 'rounded-3xl',
};
if (px >= 9990) baseIntent = 'rounded-full';
else if (radiusMap[px]) baseIntent = radiusMap[px];
else baseIntent = `rounded-[${px}px]`;
} else if (cssProperty === 'fontSize') {
const fontMap = {
12: 'text-xs',
14: 'text-sm',
16: 'text-base',
18: 'text-lg',
20: 'text-xl',
24: 'text-2xl',
30: 'text-3xl',
36: 'text-4xl',
};
if (fontMap[px]) baseIntent = fontMap[px];
else baseIntent = `text-[${px}px]`;
} else if (cssProperty === 'borderWidth') {
const borderMap = {
0: 'border-0',
1: 'border',
2: 'border-2',
4: 'border-4',
8: 'border-8',
};
if (borderMap[px]) baseIntent = borderMap[px];
else baseIntent = `border-[${px}px]`;
} else if (cssProperty === 'width') {
if (options.preserveFixedSize) {
baseIntent = `w-[${px}px]`;
} else if (px > 340 && options.atomicRole && options.atomicRole !== 'atom') {
baseIntent = isScale && scaleUnit > 0 ? `w-full max-w-${scaleUnit}` : `w-full max-w-[${px}px]`;
} else {
baseIntent = isScale && scaleUnit > 0 ? `w-${scaleUnit}` : `w-[${px}px]`;
}
} else if (cssProperty === 'height') {
if (options.preserveFixedSize) {
baseIntent = `h-[${px}px]`;
} else if (options.atomicRole && options.atomicRole !== 'atom') {
baseIntent = isScale && scaleUnit > 0 ? `min-h-${scaleUnit}` : `min-h-[${px}px]`;
} else {
baseIntent = isScale && scaleUnit > 0 ? `h-${scaleUnit}` : `h-[${px}px]`;
}
} else if (cssProperty === 'minHeight') {
baseIntent = isScale && scaleUnit > 0 ? `min-h-${scaleUnit}` : `min-h-[${px}px]`;
} else {
const prefix = prefixMap[cssProperty];
if (prefix) {
baseIntent = isScale && scaleUnit > 0 ? `${prefix}-${scaleUnit}` : `${prefix}-[${px}px]`;
}
}
} else if (cssProperty === 'fontWeight') {
const weightMap = {
'400': 'font-normal',
'500': 'font-medium',
'600': 'font-semibold',
'700': 'font-bold',
'800': 'font-extrabold',
normal: 'font-normal',
medium: 'font-medium',
semibold: 'font-semibold',
bold: 'font-bold',
};
baseIntent = weightMap[value.toLowerCase()] || `font-[${value}]`;
} else if (cssProperty === 'fontFamily') {
const stack = value.trim();
if (stack) {
const key = tailwindFontStackKey(stack);
baseIntent = key ? `font-${key}` : `font-[${tailwindFontArbitrary(stack)}]`;
}
} else if (cssProperty === 'borderWidth') {
const borderMap = {
'0': 'border-0',
'0px': 'border-0',
'1': 'border',
'1px': 'border',
'2': 'border-2',
'2px': 'border-2',
'4': 'border-4',
'4px': 'border-4',
'8': 'border-8',
'8px': 'border-8',
};
baseIntent = borderMap[value.toLowerCase()] || `border-[${value}]`;
} else if (cssProperty === 'borderStyle') {
const styleMap = {
solid: 'border-solid',
dashed: 'border-dashed',
dotted: 'border-dotted',
double: 'border-double',
none: 'border-none',
};
baseIntent = styleMap[value.toLowerCase()] || `border-${value}`;
} else if (cssProperty === 'borderColor' && value.startsWith('#')) {
if (value.toLowerCase() === '#ffffff') baseIntent = 'border-white';
else if (value.toLowerCase() === '#000000') baseIntent = 'border-black';
else baseIntent = `border-[${value}]`;
} else if (cssProperty === 'backgroundColor' && value.startsWith('#')) {
if (value.toLowerCase() === '#ffffff') baseIntent = 'bg-white';
else if (value.toLowerCase() === '#000000') baseIntent = 'bg-black';
else baseIntent = `bg-[${value}]`;
} else if (cssProperty === 'color' && value.startsWith('#')) {
if (value.toLowerCase() === '#ffffff') baseIntent = 'text-white';
else if (value.toLowerCase() === '#000000') baseIntent = 'text-black';
else baseIntent = `text-[${value}]`;
} else if (cssProperty === 'overflow') {
const v = value.trim();
if (v === 'hidden') baseIntent = 'overflow-hidden';
else if (v === 'auto') baseIntent = 'overflow-auto';
else if (v === 'visible') baseIntent = 'overflow-visible';
else if (v === 'scroll') baseIntent = 'overflow-scroll';
else if (v === 'clip') baseIntent = 'overflow-clip';
} else if (cssProperty === 'opacity') {
const v = parseFloat(value);
if (v === 0) baseIntent = 'opacity-0';
else if (v === 0.25) baseIntent = 'opacity-25';
else if (v === 0.5) baseIntent = 'opacity-50';
else if (v === 0.6) baseIntent = 'opacity-60';
else if (v === 0.75) baseIntent = 'opacity-75';
else if (v === 0.8) baseIntent = 'opacity-80';
else if (v === 1) baseIntent = 'opacity-100';
else baseIntent = `opacity-[${value}]`;
} else if (cssProperty === 'cursor') {
const v = value.trim().toLowerCase();
if (v === 'pointer') baseIntent = 'cursor-pointer';
else if (v === 'not-allowed') baseIntent = 'cursor-not-allowed';
else if (v === 'default') baseIntent = 'cursor-default';
else if (v === 'wait') baseIntent = 'cursor-wait';
else baseIntent = `cursor-${v}`;
} else if (cssProperty === 'transitionProperty' || cssProperty === 'transition') {
const v = value.trim().toLowerCase();
if (v === 'none') baseIntent = 'transition-none';
else if (v === 'all') baseIntent = 'transition-all';
else if (v === 'colors' || v.includes('color')) baseIntent = 'transition-colors';
else if (v === 'opacity') baseIntent = 'transition-opacity';
else if (v === 'transform') baseIntent = 'transition-transform';
else if (v === 'shadow' || v.includes('shadow')) baseIntent = 'transition-shadow';
else baseIntent = 'transition';
} else if (cssProperty === 'transitionDuration') {
const v = value.trim();
const m = v.match(/^(\d+)ms$/);
const ms = m ? parseInt(m[1], 10) : parseInt(v, 10);
const durationMap = {
0: 'duration-0',
75: 'duration-75',
100: 'duration-100',
150: 'duration-150',
200: 'duration-200',
300: 'duration-300',
500: 'duration-500',
700: 'duration-700',
1000: 'duration-1000',
};
baseIntent = durationMap[ms] || `duration-[${v}]`;
} else if (cssProperty === 'transitionTimingFunction') {
const v = value.trim().toLowerCase();
if (v === 'linear') baseIntent = 'ease-linear';
else if (v === 'ease-in' || v.includes('0.4, 0, 1')) baseIntent = 'ease-in';
else if (v === 'ease-out' || v.includes('0, 0, 0.2')) baseIntent = 'ease-out';
else if (v === 'ease-in-out' || v.includes('0.4, 0, 0.2')) baseIntent = 'ease-in-out';
else baseIntent = `ease-[${value}]`;
}
if (!baseIntent) return undefined;
if (stateTarget === 'hover') return `hover:${baseIntent}`;
if (stateTarget === 'focus') return `focus:${baseIntent}`;
if (stateTarget === 'active') return `active:${baseIntent}`;
if (stateTarget === 'open') return `data-[state=open]:${baseIntent}`;
if (stateTarget === 'disabled') return `disabled:${baseIntent}`;
return baseIntent;
}
}
const containerTags = new Set(['ARTICLE', 'ASIDE', 'BLOCKQUOTE', 'BODY', 'DD', 'DETAILS', 'DIV', 'FIGCAPTION',
'FIGURE', 'FOOTER', 'FORM', 'HEADER', 'LI', 'MAIN', 'NAV', 'SECTION', 'TD', 'TH']);
const noStructure = 'iframe,object,embed,video,audio,canvas,script,style,link,template,slot,#ajeito-root,[data-ajeito-ignore]';
const contextDependentTags = new Set(['CAPTION', 'COL', 'COLGROUP', 'DD', 'DT', 'LEGEND', 'LI', 'OPTGROUP', 'OPTION',
'RP', 'RT', 'SUMMARY', 'TBODY', 'TD', 'TFOOT', 'TH', 'THEAD', 'TR']);
function canEditStructure(el) {
return el.isConnected && el.getRootNode?.() === document && el !== document.body &&
el !== document.documentElement && !el.closest(noStructure) && !el.isContentEditable;
}
function isStructureContainer(el) {
return (el === document.body || canEditStructure(el)) && containerTags.has(el.tagName);
}
function containsInteractive(el) {
const selector = 'a[href],button,details,embed,iframe,input,select,textarea,summary,label,form,[tabindex]';
return el.matches(selector) || Boolean(el.querySelector(selector));
}
function canDuplicate(source) {
const unsupported = (el) => el.localName.includes('-') || el.hasAttribute('is') || Boolean(el.shadowRoot);
return !unsupported(source) && !source.querySelector(noStructure) &&
!Array.from(source.querySelectorAll('*')).some(unsupported);
}
function isValidPlacement(destination, nodes, type, tag) {
if (destination.closest('a,button,label') && (tag === 'button' || nodes.some(containsInteractive))) return false;
if (destination.closest('form') && nodes.some((node) => node.matches('form') || node.querySelector('form'))) return false;
if (type === 'wrap') return nodes.every((node) => !contextDependentTags.has(node.tagName));
return nodes.every((node) => node.parentElement === destination || !contextDependentTags.has(node.tagName));
}
function getSiblingTargets(parent, targets) {
const selected = new Set(targets);
return Array.from(parent.children).filter((node) => selected.has(node));
}
function canWrapTargets(nodes, parent) {
if (nodes.some((node, index) => node.parentElement !== parent ||
(index > 0 && nodes[index - 1].nextElementSibling !== node))) return false;
const end = nodes[nodes.length - 1];
for (let node = nodes[0]; node && node !== end; node = node.nextSibling) {
if (node.nodeType === Node.TEXT_NODE && node.textContent?.trim()) return false;
}
return true;
}
function cloneForStructure(source, id, prepareDuplicate) {
const copy = source.cloneNode(true);
const nodes = [copy, ...copy.querySelectorAll('*')];
const originals = [source, ...source.querySelectorAll('*')];
const pairs = [];
const ids = new Map();
for (const [index, el] of nodes.entries()) {
const original = originals[index];
if (el instanceof HTMLElement && original instanceof HTMLElement) {
pairs.push({ source: original, copy: el });
prepareDuplicate?.(original, el);
}
const oldId = el.getAttribute('id');
if (!oldId) continue;
const nextId = `${id}-${index + 1}`;
if (!ids.has(oldId)) ids.set(oldId, nextId);
el.setAttribute('id', nextId);
}
const references = new Set(['aria-activedescendant', 'aria-controls', 'aria-describedby', 'aria-details', 'aria-errormessage',
'aria-flowto', 'aria-labelledby', 'aria-owns', 'for', 'form', 'headers', 'list', 'popovertarget']);
for (const el of nodes) {
for (const attr of Array.from(el.attributes)) {
const runtimeAttribute = attr.name.startsWith('data-ajeito-') && attr.name !== 'data-ajeito-props' &&
attr.name !== 'data-ajeito-slot';
if (attr.name.startsWith('on') || runtimeAttribute) {
el.removeAttribute(attr.name);
} else if (references.has(attr.name)) {
attr.value = attr.value.replace(/\S+/g, (token) => ids.get(token) || token);
} else if (attr.name === 'href' || attr.name === 'xlink:href') {
const target = attr.value.startsWith('#') && ids.get(attr.value.slice(1));
if (target) attr.value = `#${target}`;
} else if (attr.value.includes('url(')) {
attr.value = attr.value.replace(/url\((["']?)#([^\s"')]+)\1\)/g, (match, quote, token) => {
const target = ids.get(token);
return target ? `url(${quote}#${target}${quote})` : match;
});
}
}
}
return { copy, pairs };
}
class StructureDraft {
active = [];
submitted = new Map();
refs = new Map();
selectors = new WeakMap();
initialChildren = new WeakMap();
sequence = 0;
clear() {
this.active.length = 0;
this.submitted.clear();
this.refs.clear();
this.selectors = new WeakMap();
this.initialChildren = new WeakMap();
this.sequence = 0;
}
selector(el) { return this.selectors.get(el); }
originalPreviewOrder(parent) {
return this.active.some((entry) => entry.parents.includes(parent)) ? this.initialChildren.get(parent) : undefined;
}
rememberReferences(selectors) {
for (const selector of selectors) {
if (typeof selector !== 'string' || !selector || selector.startsWith('[data-ajeito-structure=')) continue;
const el = this.resolve(selector);
if (el) this.refs.set(selector, el);
}
}
resolve(selector) {
const known = this.refs.get(selector);
if (known) return known;
try {
const el = document.querySelector(selector);
return el instanceof HTMLElement ? el : null;
} catch { return null; }
}
bindTree(root, selectorFor) {
for (const el of [root, ...root.querySelectorAll('*')]) {
if (!(el instanceof HTMLElement) || el.closest('#ajeito-root,[data-ajeito-ignore]') || this.selectors.has(el)) continue;
const selector = selectorFor(el);
if (!selector) continue;
this.selectors.set(el, selector);
this.refs.set(selector, el);
}
}
bindSource(root, selectorFor) {
this.bindTree(root, (el) => this.selectors.get(el) || selectorFor(el));
}
bindCreated(el, ref) {
this.selectors.set(el, ref);
this.refs.set(ref, el);
this.bindTree(el, (node) => {
const segments = [];
for (let child = node; child !== el && child.parentElement; child = child.parentElement) {
segments.unshift(`:nth-child(${Array.from(child.parentElement.children).indexOf(child) + 1})`);
}
return [ref, ...segments].join(' > ');
});
}
rebindCreatedTree(el) {
const ref = this.selectors.get(el);
if (ref?.startsWith('[data-ajeito-structure=')) this.bindCreated(el, ref);
}
create(edit, selectorFor, prepareDuplicate) {
let targets = 'targets' in edit ? [...new Set(edit.targets)] : [];
const source = targets[0]?.parentElement;
const destination = 'parent' in edit ? edit.parent : source;
if (edit.type === 'insert' ? !destination : !source || !targets.every((el) => el.parentElement === source)) return null;
if (targets.some((el) => !canEditStructure(el))) return null;
if (edit.type !== 'remove' && (!destination || !isStructureContainer(destination))) return null;
if (edit.type === 'duplicate' && (targets.length !== 1 || !canDuplicate(targets[0]))) return null;
if (edit.type === 'wrap' && source) {
targets = getSiblingTargets(source, targets);
if (!canWrapTargets(targets, source)) return null;
}
if (edit.type === 'move' && (targets.length !== 1 || edit.parent === source && edit.before === undefined ||
targets.some((el) => el.contains(edit.parent)) || (edit.before && edit.before.parentElement !== edit.parent))) return null;
if (edit.type === 'move' && (edit.before === targets[0] ||
(edit.parent === source && edit.before === targets[0].nextElementSibling))) return null;
if (edit.type !== 'remove' && destination &&
!isValidPlacement(destination, targets, edit.type, edit.type === 'insert' ? edit.tag : undefined)) return null;
if (source) this.bindSource(source, selectorFor);
if (destination && destination !== source) this.bindSource(destination, selectorFor);
const anchor = edit.type === 'insert' ? destination : targets[0];
if (!anchor) return null;
const ref = (el) => this.selectors.get(el) || selectorFor(el);
const next = edit.type === 'duplicate' ? targets[0].nextElementSibling : edit.type === 'wrap' ? targets[0]
: edit.type === 'move' ? edit.before : null;
const sequence = ++this.sequence;
const id = `structure-${Date.now().toString(36)}-${sequence}-${Math.random().toString(36).slice(2, 7)}`;
const creates = ['insert', 'duplicate', 'wrap'].includes(edit.type);
const data = {
id, sequence, type: edit.type, anchor: ref(anchor), targets: targets.map(ref),
parent: destination && edit.type !== 'remove' ? ref(destination) : undefined,
before: next instanceof HTMLElement ? ref(next) : undefined,
created: creates ? `[data-ajeito-structure="${id}"]` : undefined,
tag: edit.type === 'insert' ? edit.tag : edit.type === 'wrap' ? 'div' : undefined,
text: edit.type === 'insert' ? edit.text : undefined,
};
return this.prepare(data, prepareDuplicate);
}
prepare(data, prepareDuplicate) {
if (!data || !Array.isArray(data.targets) || !['insert', 'duplicate', 'remove', 'wrap', 'move'].includes(data.type)) return null;
const anchor = this.resolve(data.anchor);
const targets = data.targets.map((ref) => this.resolve(ref));
if (!anchor?.isConnected || targets.some((el) => !el || !canEditStructure(el))) return null;
const nodes = targets;
const parent = data.parent && this.resolve(data.parent);
const before = data.before ? this.resolve(data.before) : null;
if (data.type !== 'remove' && (!parent || !isStructureContainer(parent) || nodes.some((el) => el.contains(parent)))) return null;
if (parent && !isValidPlacement(parent, nodes, data.type, data.tag)) return null;
if (data.before && before?.parentElement !== parent) return null;
if (!nodes.length && data.type !== 'insert') return null;
if (data.type === 'insert' && (nodes.length || parent !== anchor)) return null;
if (data.type === 'duplicate' && (nodes.length !== 1 || nodes[0].parentElement !== parent || !canDuplicate(nodes[0]))) return null;
if (data.type === 'wrap' && (!parent || data.tag !== 'div' || before !== nodes[0] || !canWrapTargets(nodes, parent))) return null;
if (data.type === 'move' && (nodes.length !== 1 || before === nodes[0])) return null;
const removedFrom = data.type === 'remove' ? nodes[0].parentElement : null;
if (data.type === 'remove' && (!removedFrom || nodes.some((node) => node.parentElement !== removedFrom))) return null;
const remember = (el) => {
const path = (node) => {
const known = this.selectors.get(node);
if (known) return known;
const p = node.parentElement;
return p ? `${path(p)} > :nth-child(${Array.from(p.children).indexOf(node) + 1})` : ':root';
};
this.bindTree(el, path);
};
remember(anchor);
for (const node of nodes) {
if (node.parentElement && node.parentElement !== parent && node.parentElement !== anchor) remember(node.parentElement);
}
if (parent && parent !== anchor) remember(parent);
const parents = [...new Set([...nodes.flatMap((el) => el.parentElement ? [el.parentElement] : []), ...(parent ? [parent] : [])])];
for (const ref of [data.anchor, data.parent, data.before, ...data.targets]) {
if (ref) {
const el = this.resolve(ref);
if (el) this.refs.set(ref, el);
}
}
this.sequence = Math.max(this.sequence, data.sequence || 0);
let created;
let copies;
if (data.created && data.created === `[data-ajeito-structure="${data.id}"]` && /^[\w-]+$/.test(data.id)) {
if (data.type === 'duplicate') {
const duplicate = cloneForStructure(nodes[0], data.id, prepareDuplicate);
created = duplicate.copy;
copies = duplicate.pairs;
}
else if (data.tag && ['div', 'p', 'span', 'button'].includes(data.tag)) {
created = document.createElement(data.tag);
if (created instanceof HTMLButtonElement) created.type = 'button';
if (data.type === 'insert') created.textContent = data.text || '';
}
if (created) {
created.dataset.ajeitoStructure = data.id;
this.bindCreated(created, data.created);
}
}
if (['insert', 'duplicate', 'wrap'].includes(data.type) && !created) return null;
const orderedNodes = removedFrom ? getSiblingTargets(removedFrom, nodes) : nodes;
const placements = orderedNodes.map((element) => ({ element, parent: element.parentElement, before: element.nextSibling }));
const redo = () => {
for (const container of parents) {
if (!this.active.some((change) => change.parents.includes(container))) {
this.initialChildren.set(container, Array.from(container.childNodes));
}
}
if (created && parent) parent.insertBefore(created, before?.parentElement === parent ? before : null);
if (data.type === 'wrap' && created) created.append(...nodes);
if (data.type === 'move' && parent) parent.insertBefore(nodes[0], before?.parentElement === parent ? before : null);
if (data.type === 'remove') for (const node of nodes) node.remove();
};
const undo = () => {
if (['wrap', 'move', 'remove'].includes(data.type)) {
for (const placement of placements.slice().reverse()) {
placement.parent?.insertBefore(placement.element,
placement.before?.parentNode === placement.parent ? placement.before : null);
}
}
created?.remove();
};
return { data, anchor, selection: created || nodes[0], parents, copies, undo, redo };
}
forget(ids) {
for (const entry of this.active.splice(0)) {
if (ids.has(entry.data.id)) this.submitted.set(entry.data.id, entry);
else this.active.push(entry);
}
}
recover(data, prepareDuplicate) {
const entry = this.submitted.get(data.id);
this.submitted.delete(data.id);
if (entry) {
const reachable = (element, visited = new Set()) => {
if (element.isConnected) return true;
if (visited.has(element)) return false;
visited.add(element);
for (const change of [...this.active, ...this.submitted.values()]) {
if (change.data.type !== 'remove' || !change.data.targets.some((target) => this.resolve(target)?.contains(element))) continue;
if (change.parents.some((parent) => reachable(parent, visited))) return true;
}
return false;
};
return [entry.anchor, entry.selection, ...entry.parents].some((element) => reachable(element)) ? entry : null;
}
const restored = this.prepare(data, prepareDuplicate);
restored?.redo();
return restored;
}
}
                     
class SessionStoreBase extends SessionStoreTailwind {
sessionId;
records = new Map();
structureDraft = new StructureDraft();
undoStack = [];
redoStack = [];
designFidelity = 'snap-to-system';
userNotes = '';
changeListeners = new Set();
counter = 0;
isPerformingRedo = false;
emitSuppressionDepth = 0;
originalStyleAttrs = new WeakMap();
autoPersistenceEnabled = true;
customStorageKey;
customStorageProvider;
editModeEnabled = true;
baseComputedCache = new WeakMap();
authorialInlineProbes = new WeakMap();
preloadKeys = new WeakMap();
_previewCssMap;
constructor() {
super();
this.sessionId = `ajeito-${Date.now().toString(36)}`;
}
originalChildOrders = new Map();
applyChildOrder(parent, nodes) {
if (parent.childNodes.length !== nodes.length || nodes.some((node) => node.parentNode !== parent)) return;
for (const [index, node] of nodes.entries()) {
const current = parent.childNodes[index];
if (current !== node) parent.insertBefore(node, current);
}
}
getStorageSelector(el, fallback, positional = false) {
const structural = this.structureDraft?.selector(el);
if (structural) return structural;
const selectorPath = fallback || buildDeterministicSelector(el);
if (selectorPath.startsWith('#') || (!positional && !this.originalChildOrders.size) || !el.ownerDocument) {
return selectorPath;
}
const segments = [];
let touched = false;
let node = el;
while (node.parentElement) {
const parent = node.parentElement;
const original = this.originalChildOrders.get(parent);
const originalIndex = original?.filter((child) => child.nodeType === 1).indexOf(node) ?? -1;
const index = originalIndex >= 0 ? originalIndex : Array.from(parent.children).indexOf(node);
touched ||= originalIndex >= 0;
segments.unshift(`:nth-child(${index + 1})`);
node = parent;
}
return (positional || touched) && node === el.ownerDocument.documentElement
? [':root', ...segments].join(' > ')
: selectorPath;
}
onChange(listener) {
this.changeListeners.add(listener);
return () => this.changeListeners.delete(listener);
}
emitChange() {
if (this.emitSuppressionDepth > 0) return;
for (const listener of this.changeListeners) {
listener();
}
}
getDesignFidelity() {
return this.designFidelity;
}
setDesignFidelity(mode) {
this.designFidelity = mode;
this.persistToLocalStorage();
this.emitChange();
}
getUserNotes() {
return this.userNotes;
}
setUserNotes(notes) {
this.userNotes = notes;
this.persistToLocalStorage();
}
isEditMode() {
return this.editModeEnabled;
}
setEditMode(enabled) {
this.editModeEnabled = enabled;
this.persistToLocalStorage();
this.emitChange();
}
canUndo() {
return this.undoStack.length > 0;
}
canRedo() {
return this.redoStack.length > 0;
}
getUndoCount() {
return this.undoStack.length;
}
getRedoCount() {
return this.redoStack.length;
}
clearUndoRedo() {
this.undoStack = [];
this.redoStack = [];
this.persistToLocalStorage();
this.emitChange();
}
enableAutoPersistence(enabled = true) {
this.autoPersistenceEnabled = enabled;
}
isAutoPersistenceEnabled() {
return this.autoPersistenceEnabled;
}
setStorageKey(key) {
this.customStorageKey = key;
}
setStorageProvider(storage) {
this.customStorageProvider = storage;
}
getStorageKey() {
if (this.customStorageKey) return this.customStorageKey;
const path =
typeof window !== 'undefined' && window.location && window.location.pathname
? window.location.pathname
: '';
return path ? `ajeito:session:${path}` : 'ajeito:session';
}
getStorage() {
if (this.customStorageProvider) {
return this.customStorageProvider;
}
if (typeof localStorage !== 'undefined') {
return localStorage;
}
return null;
}
computeContrast(el) {
return (this.constructor).computeElementContrast(el);
}
persistToLocalStorage(customKey) {
if (!this.autoPersistenceEnabled || this.emitSuppressionDepth > 0) return false;
const storage = this.getStorage();
if (!storage) return false;
const key = customKey || this.getStorageKey();
try {
const activeRecords = [];
const structures = this.structureDraft?.active;
const structuralAnchors = new Set(structures?.map((entry) => entry.anchor));
for (const [el, rec] of this.records.entries()) {
const hasStyles = Object.keys(rec.styleDiff).length > 0;
const hasText = Boolean(rec.textDiff?.changed);
const hasGeo = Boolean(rec.geometryDiff && Object.keys(rec.geometryDiff).length > 0);
const hasLayout = Boolean(rec.layoutAction);
if (hasStyles || hasText || hasGeo || hasLayout || rec.componentPropsDiff?.length || structuralAnchors.has(el)) {
activeRecords.push({
selectorPath: this.getStorageSelector(el, rec.selectorPath),
tagName: rec.tagName,
targetScope: rec.targetScope,
listScope: rec.listContext.listScope,
originalClasses: rec.originalClasses,
styleDiff: rec.styleDiff,
cascadeDiffs: rec.cascadeDiffs,
textDiff: rec.textDiff,
componentPropsDiff: rec.componentPropsDiff,
activeBreakpointWidth: rec.computedContext?.activeBreakpointWidth,
canvasActions: rec.canvasActions,
geometryDiff: rec.geometryDiff,
layoutAction: rec.layoutAction,
});
}
}
const hasNonDefaultPrefs = this.designFidelity !== 'snap-to-system' || !this.editModeEnabled;
if (
activeRecords.length === 0 &&
this.undoStack.length === 0 &&
this.redoStack.length === 0 &&
!this.userNotes &&
!hasNonDefaultPrefs
) {
storage.removeItem(key);
return true;
}
const serializeEntry = (entry) => ({
group: entry.group,
structureData: entry.structure?.data || entry.structureData,
componentChange: entry.componentChange,
componentPrevious: entry.componentPrevious,
selectorPath: entry.selectorPath?.startsWith('[data-ajeito-structure=') ? entry.selectorPath
: this.getStorageSelector(entry.element, entry.selectorPath),
type: entry.type,
cssProperty: entry.cssProperty,
previousInlineValue: entry.previousInlineValue,
newValue: entry.newValue,
styleOptions: entry.styleOptions,
previousText: entry.previousText,
newText: entry.newText,
previousHtml: entry.previousHtml,
newHtml: entry.newHtml,
textDetails: entry.textDetails,
previousDiffEntry: entry.previousDiffEntry,
breakpointWidth: entry.breakpointWidth,
previousBreakpointWidth: entry.previousBreakpointWidth,
parentSelector: entry.parent ? this.getStorageSelector(entry.parent, entry.parentSelector) : undefined,
previousIndex: entry.previousIndex,
newIndex: entry.newIndex,
previousSiblingIndex: entry.previousSiblingIndex,
previousLayoutAction: entry.previousLayoutAction,
addedFlags: entry.addedFlags,
removedFlags: entry.removedFlags,
geometryKey: entry.geometryKey,
previousGeometryEntry: entry.previousGeometryEntry,
autoInline: entry.autoInline,
autoStyleDiffKeys: entry.autoStyleDiffKeys,
previousTextDiff: entry.previousTextDiff,
});
const serializedUndo = this.undoStack.map(serializeEntry);
const serializedRedo = this.redoStack.map(serializeEntry);
const childOrders = [];
for (const [parent, original] of this.originalChildOrders) {
const preview = this.structureDraft?.originalPreviewOrder(parent) || Array.from(parent.childNodes);
if (preview.length !== original.length) continue;
const originalIndex = new Map(original.map((node, index) => [node, index]));
const order = preview.map((node) => originalIndex.get(node) ?? -1);
if (order.includes(-1) || order.every((index, position) => index === position)) continue;
childOrders.push({ parentSelector: this.getStorageSelector(parent), order });
}
const state = {
version: 1,
sessionId: this.sessionId,
url: typeof window !== 'undefined' && window.location ? window.location.href : '',
timestamp: Date.now(),
designFidelity: this.designFidelity,
userNotes: this.userNotes,
editModeEnabled: this.editModeEnabled,
records: activeRecords,
undoStack: serializedUndo,
redoStack: serializedRedo,
childOrders: childOrders.length > 0 ? childOrders : undefined,
structure: structures?.length ? structures.map((entry) => entry.data) : undefined,
};
try {
storage.setItem(key, JSON.stringify(state));
} catch {
storage.setItem(key, JSON.stringify({ ...state, undoStack: [], redoStack: [] }));
}
return true;
} catch {
return false;
}
}
}
class SessionStoreRecords extends SessionStoreBase {
getModificationCount() {
let n = 0;
const anchors = new Set(this.structureDraft?.active.map((entry) => entry.anchor));
for (const [el, rec] of this.records.entries()) {
if (anchors.has(el)) { n++; continue; }
if (el.isConnected === false) continue;
if (SessionStoreRecords.hasModifications(rec)) n++;
}
return n;
}
static hasDirectTextNode(el) {
const nodes = el?.childNodes;
if (!nodes) return false;
for (let i = 0; i < nodes.length; i++) {
const node = nodes[i];
if (node && node.nodeType === 3 && String(node.textContent || '').trim() !== '') return true;
}
return false;
}
static touchesContrastProps(rec) {
const contrastProps = ['color', 'backgroundColor', 'backgroundImage', 'opacity'];
for (const key of Object.keys(rec.styleDiff || {})) {
const prop = key.includes(':') ? key.split(':').pop(): key;
if (contrastProps.includes(prop)) return true;
}
return false;
}
static isContrastAlertRelevant(rec, hasDirectText) {
if (!rec.accessibilityCheck || rec.accessibilityCheck.wcagLevel !== 'FAIL') return false;
return hasDirectText || SessionStoreRecords.touchesContrastProps(rec);
}
static hasModifications(rec) {
return (
Object.keys(rec.styleDiff).length > 0 ||
Boolean(rec.textDiff?.changed) ||
Boolean(rec.componentPropsDiff?.length) ||
Boolean(rec.geometryDiff && Object.keys(rec.geometryDiff).length > 0) ||
Boolean(rec.layoutAction)
);
}
getRecordForElement(el) {
return this.records.get(el);
}
getDuplicateBaselineStyle(el) {
const styles = this.records.get(el)?.styleDiff;
return styles && Object.keys(styles).length ? this.originalStyleAttrs.get(el) : undefined;
}
getRecord(el) {
return this.records.get(el);
}
ensureRecord(el, listContextOverride) {
let existing = this.records.get(el);
if (existing) {
this.syncPreloadedClasses(el, existing);
return existing;
}
if (!this.originalStyleAttrs.has(el) && typeof el.getAttribute === 'function') {
this.originalStyleAttrs.set(el, el.getAttribute('style') || '');
}
this.counter += 1;
const parent = el.parentElement;
const parentComputed = parent ? window.getComputedStyle(parent) : null;
const stack = extractComponentStack(el);
const listContext = listContextOverride || SelectionEngine.detectListContext(el);
const behaviorContext = detectComponentBehaviors(el);
const record = {
id: `ajeito-${this.counter}`,
tagName: el.tagName.toLowerCase(),
selectorPath: this.getStorageSelector(el),
componentStack: stack,
targetScope: 'instance-only',
listContext,
behaviorContext,
originalClasses: typeof el.className === 'string' ? el.className : '',
computedContext: {
parentDisplay: parentComputed?.display || 'block',
parentFlexDirection: parentComputed?.flexDirection || undefined,
parentAlignItems: parentComputed?.alignItems || undefined,
parentJustifyContent: parentComputed?.justifyContent || undefined,
parentGap: parentComputed?.gap || undefined,
activeBreakpointWidth: window.innerWidth,
},
canvasActions: [],
styleDiff: {},
cascadeDiffs: {
default: {},
hover: {},
focus: {},
active: {},
open: {},
disabled: {},
},
};
SessionStoreTailwind.preloadExistingClasses(el, record);
this.preloadKeys.set(el, SessionStoreRecords.preloadKeyFor(el));
this.records.set(el, record);
return record;
}
setBoundaryContext(el, ctx) {
if (!el) return;
if (!ctx && !this.records.has(el)) return;
const record = this.ensureRecord(el);
if (ctx) record.boundaryContext = ctx;
else delete record.boundaryContext;
}
static preloadKeyFor(el) {
return `${typeof el.className === 'string' ? el.className : ''}|${getTailwindCustomVersion()}`;
}
refreshPreloadedClasses(el) {
const record = this.records.get(el);
return record ? this.syncPreloadedClasses(el, record) : false;
}
syncPreloadedClasses(el, record) {
const key = SessionStoreRecords.preloadKeyFor(el);
const previous = this.preloadKeys.get(el);
if (previous === undefined) {
this.preloadKeys.set(el, key);
return false;
}
if (previous === key) return false;
this.preloadKeys.set(el, key);
const droppedProps = new Set();
for (const branch of Object.values(record.cascadeDiffs || {})) {
if (!branch) continue;
for (const [prop, diff] of Object.entries(branch)) {
if (diff && diff.isPreloaded) {
delete branch[prop];
droppedProps.add(prop);
}
}
}
SessionStoreTailwind.preloadExistingClasses(el, record);
record.originalClasses = typeof el.className === 'string' ? el.className : '';
for (const prop of droppedProps) this.resetInlineIfUnused(el, record, prop);
if (typeof el.getAttribute === 'function' && el.getAttribute('data-ajeito-id')) {
this.applyStatePreview(el, record.behaviorContext?.activeStateTarget || 'default');
}
return true;
}
static flagDelta(before, after) {
const added = after.filter((f) => !before.includes(f));
const removed = before.filter((f) => !after.includes(f));
return {
addedFlags: added.length > 0 ? added : undefined,
removedFlags: removed.length > 0 ? removed : undefined,
};
}
addActionFlag(record, action) {
if (!record.canvasActions.includes(action)) {
record.canvasActions.push(action);
}
}
setElementTargetScope(el, scope) {
const record = this.ensureRecord(el);
record.targetScope = scope;
this.persistToLocalStorage();
this.emitChange();
}
setElementListScope(el, listScope) {
const record = this.ensureRecord(el);
record.listContext.listScope = listScope;
this.persistToLocalStorage();
this.emitChange();
}
cleanupEmptyRecord(el) {
const rec = this.records.get(el);
if (!rec) return;
const hasStyles = Object.keys(rec.styleDiff).length > 0;
const hasText = Boolean(rec.textDiff?.changed);
const hasGeo = Boolean(rec.geometryDiff && Object.keys(rec.geometryDiff).length > 0);
const hasLayout = Boolean(rec.layoutAction) || this.structureDraft?.active.some((entry) => entry.anchor === el);
if (!hasStyles && !hasText && !hasGeo && !hasLayout && !rec.componentPropsDiff?.length) {
this.restoreOriginalInlineStyles(el, rec);
this.records.delete(el);
}
}
restoreOriginalInlineStyles(el, rec) {
if (typeof document === 'undefined' || !el?.style) return;
const props = new Set();
for (const branch of Object.values(rec.cascadeDiffs || {})) {
for (const k of Object.keys(branch || {})) props.add(k);
}
for (const k of Object.keys(rec.styleDiff || {})) {
props.add(k.includes(':') ? k.split(':').pop(): k);
}
const originalAttr = this.originalStyleAttrs.get(el) ?? '';
const tmp = document.createElement('div');
tmp.setAttribute('style', originalAttr);
for (const prop of props) {
el.style[prop] = (tmp.style)[prop] || '';
}
if (props.has('backgroundColor')) {
el.style.backgroundImage = tmp.style.backgroundImage || '';
}
if (!originalAttr && el.getAttribute('style') === '') {
el.removeAttribute('style');
}
el.removeAttribute?.('data-ajeito-state-target');
el.removeAttribute?.('data-ajeito-editing-base');
const id = (el.getAttribute?.('data-ajeito-id')) || rec.id;
const map = this._previewCssMap;
if (map?.delete(id)) {
const sheet = document.getElementById('ajeito-preview-sheet');
if (sheet) sheet.textContent = Array.from(map.values()).join('\n');
}
}
}
function normalizeFlexAlignmentValue(prop, value) {
if (prop !== 'justifyContent' && prop !== 'alignItems' && prop !== 'alignContent') return value;
if (value === 'flow-start') return 'flex-start';
if (value === 'flow-end') return 'flex-end';
return value;
}
class SessionStoreStatePreview extends SessionStoreRecords {
invalidateComputedStyles() {
this.baseComputedCache = new WeakMap();
}
setElementStateTarget(el, target) {
const record = this.ensureRecord(el);
record.behaviorContext.activeStateTarget = target;
this.applyStatePreview(el, target);
this.emitChange();
}
applyStatePreview(el, target) {
const record = this.records.get(el);
if (!record) return;
if (typeof el.setAttribute === 'function' && !el.getAttribute('data-ajeito-id')) {
el.setAttribute('data-ajeito-id', record.id);
}
if (target !== 'default') {
if (typeof el.setAttribute === 'function') {
el.setAttribute('data-ajeito-state-target', target);
}
if (typeof el.removeAttribute === 'function') {
el.removeAttribute('data-ajeito-editing-base');
}
} else {
if (typeof el.removeAttribute === 'function') {
el.removeAttribute('data-ajeito-state-target');
}
if (typeof el.setAttribute === 'function') {
el.setAttribute('data-ajeito-editing-base', 'true');
}
}
const propsToApply = new Set();
if (record.cascadeDiffs) {
for (const st of ['default', 'hover', 'focus', 'active', 'open', 'disabled']) {
const branch = record.cascadeDiffs[st];
if (branch) {
for (const k of Object.keys(branch)) {
propsToApply.add(k);
}
}
}
}
for (const prop of propsToApply) {
const baseDiff = record.cascadeDiffs?.default?.[prop];
if (baseDiff) {
SessionStoreStatePreview.writeInlinePreview(el, prop, baseDiff);
} else {
el.style[prop] = this.getAuthorialInline(el, prop);
}
}
if (propsToApply.has('backgroundColor') && !propsToApply.has('backgroundImage')) {
el.style.backgroundImage = this.getAuthorialInline(el, 'backgroundImage');
}
if (target !== 'default' && record.cascadeDiffs?.[target]) {
for (const [prop, diff] of Object.entries(record.cascadeDiffs[target])) {
SessionStoreStatePreview.writeInlinePreview(el, prop, diff);
}
if (record.cascadeDiffs[target]['backgroundColor'] && !record.cascadeDiffs[target]['backgroundImage']) {
el.style.backgroundImage = 'none';
}
}
this.syncDynamicPreviewStylesheet(el, record, target);
}
getAuthorialInline(el, prop) {
if (typeof document === 'undefined') return '';
const original = this.originalStyleAttrs.get(el);
if (!original) return '';
let probe = this.authorialInlineProbes.get(el);
if (!probe) {
probe = document.createElement('div');
probe.setAttribute('style', original);
this.authorialInlineProbes.set(el, probe);
}
return String((probe.style)[prop] || '');
}
releaseStatePreview(el) {
if (!el) return;
const record = this.records.get(el);
if (record) {
if (record.behaviorContext) record.behaviorContext.activeStateTarget = 'default';
this.applyStatePreview(el, 'default');
}
if (typeof el.removeAttribute === 'function') {
el.removeAttribute('data-ajeito-state-target');
el.removeAttribute('data-ajeito-editing-base');
}
if (record) this.syncDynamicPreviewStylesheet(el, record, 'default');
}
static writeInlinePreview(el, prop, diff) {
const value = SessionStoreStatePreview.toInlinePreviewValue(prop, diff);
if (
value &&
!diff.isPreloaded &&
SessionStoreStatePreview.isImportantTailwindIntent(diff.tailwindIntent) &&
typeof el.style.setProperty === 'function'
) {
el.style.setProperty(prop.replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`), value, 'important');
return;
}
el.style[prop] = value;
}
static toInlinePreviewValue(prop, diff) {
const value = diff?.after ?? '';
if (prop !== 'transitionProperty') return value;
const intent = (diff.tailwindIntent || '').replace(/^[a-z-]+:/, '');
const TW_DEFAULT =
'color, background-color, border-color, text-decoration-color, fill, stroke, opacity, box-shadow, transform, filter, backdrop-filter';
const TW_COLORS = 'color, background-color, border-color, text-decoration-color, fill, stroke';
if (intent === 'transition') return TW_DEFAULT;
const v = value.trim().toLowerCase();
if (v === 'colors') return TW_COLORS;
if (v === 'shadow') return 'box-shadow';
return value;
}
static buildTransitionShorthand(propList, duration, easing) {
const props = String(propList || 'all')
.split(',')
.map((p) => p.trim())
.filter(Boolean);
if (props.length === 0 || props.includes('none')) return 'none';
return props.map((p) => `${p} ${duration} ${easing}`).join(', ');
}
syncDynamicPreviewStylesheet(el, record, activeTarget = record.behaviorContext?.activeStateTarget || 'default') {
if (typeof document === 'undefined') return;
let sheet = document.getElementById('ajeito-preview-sheet');
if (!sheet) {
sheet = document.createElement('style');
sheet.id = 'ajeito-preview-sheet';
document.head?.appendChild(sheet);
}
const id = el.getAttribute ? el.getAttribute('data-ajeito-id') || record.id : record.id;
const isEditing =
typeof el.getAttribute === 'function' &&
Boolean(el.getAttribute('data-ajeito-state-target') || el.getAttribute('data-ajeito-editing-base'));
const css = buildPreviewCss(record, id, activeTarget, isEditing, SessionStoreStatePreview.toInlinePreviewValue);
const previewMap = (this._previewCssMap = this._previewCssMap || new Map());
previewMap.set(id, css);
let fullCss = '';
for (const r of previewMap.values()) {
fullCss += r + '\n';
}
sheet.textContent = fullCss;
}
removeStateStyleOverride(el, cssProperty, target) {
const record = this.records.get(el);
if (!record || !record.cascadeDiffs?.[target]) return;
delete record.cascadeDiffs[target][cssProperty];
delete record.styleDiff[`${target}:${cssProperty}`];
this.resetInlineIfUnused(el, record, cssProperty);
this.applyStatePreview(el, record.behaviorContext.activeStateTarget);
this.emitChange();
}
resetInlineIfUnused(el, record, prop) {
for (const branch of Object.values(record.cascadeDiffs || {})) {
if (branch && branch[prop]) return;
}
el.style[prop] = this.getAuthorialInline(el, prop);
if (prop === 'backgroundColor') {
let hasImage = false;
for (const branch of Object.values(record.cascadeDiffs || {})) {
if (branch && branch['backgroundImage']) hasImage = true;
}
if (!hasImage) el.style.backgroundImage = this.getAuthorialInline(el, 'backgroundImage');
}
}
getEffectiveStyle(el, cssProperty, target) {
const record = this.records.get(el);
if (record) this.syncPreloadedClasses(el, record);
const activeTarget = target || record?.behaviorContext?.activeStateTarget || 'default';
if (activeTarget !== 'default' && record?.cascadeDiffs?.[activeTarget]?.[cssProperty]) {
const diff = record.cascadeDiffs[activeTarget][cssProperty];
const baseDiff = record.cascadeDiffs.default?.[cssProperty];
if (
diff.isPreloaded &&
baseDiff &&
SessionStoreStatePreview.isImportantTailwindIntent(baseDiff.tailwindIntent) &&
!SessionStoreStatePreview.isImportantTailwindIntent(diff.tailwindIntent)
) {
return {
value: baseDiff.after,
isInherited: true,
tailwindIntent: baseDiff.tailwindIntent,
isPreloaded: Boolean(baseDiff.isPreloaded),
};
}
return {
value: diff.after,
isInherited: false,
tailwindIntent: diff.tailwindIntent,
isPreloaded: Boolean(diff.isPreloaded),
};
}
if (record?.cascadeDiffs?.default?.[cssProperty]) {
const diff = record.cascadeDiffs.default[cssProperty];
return {
value: diff.after,
isInherited: activeTarget !== 'default',
tailwindIntent: diff.tailwindIntent,
isPreloaded: Boolean(diff.isPreloaded),
};
}
const val = this.readBaseComputed(el, cssProperty) || el.style[cssProperty] || '';
return {
value: val,
isInherited: activeTarget !== 'default',
};
}
readBaseComputed(el, cssProperty) {
const cls = typeof el.className === 'string' ? el.className : '';
const original = this.originalStyleAttrs.get(el) ?? '';
const width = typeof window !== 'undefined' ? window.innerWidth : 0;
const key = cls + '|' + original + '|' + width;
let entry = this.baseComputedCache.get(el);
if (!entry || entry.key !== key) {
entry = { key, values: {} };
this.baseComputedCache.set(el, entry);
}
if (Object.prototype.hasOwnProperty.call(entry.values, cssProperty)) {
return entry.values[cssProperty];
}
const fromClone = this.readComputedOnCleanClone(el, cssProperty);
if (fromClone !== null) {
entry.values[cssProperty] = fromClone;
return fromClone;
}
return typeof window !== 'undefined' && typeof window.getComputedStyle === 'function'
? String((window.getComputedStyle(el))[cssProperty] || '')
: '';
}
readComputedOnCleanClone(el, cssProperty) {
if (
typeof document === 'undefined' ||
typeof window === 'undefined' ||
typeof window.getComputedStyle !== 'function' ||
typeof el.cloneNode !== 'function' ||
!el.parentNode ||
el.isConnected === false ||
String(el.tagName || '').includes('-')
) {
return null;
}
let clone = null;
try {
clone = el.cloneNode(false);
for (const attr of [
'data-ajeito-id',
'data-ajeito-state-target',
'data-ajeito-editing-base',
'disabled',
'aria-disabled',
'data-disabled',
]) {
clone.removeAttribute(attr);
}
const authorial = this.originalStyleAttrs.has(el)
? this.originalStyleAttrs.get(el) || ''
: (typeof el.getAttribute === 'function' && el.getAttribute('style')) || '';
const separator = authorial.trim() && !authorial.trim().endsWith(';') ? ';' : '';
clone.setAttribute(
'style',
authorial +
separator +
'visibility:hidden !important;position:fixed !important;pointer-events:none !important;transition:none !important;animation:none !important;'
);
el.parentNode.insertBefore(clone, el.nextSibling);
return String((window.getComputedStyle(clone))[cssProperty] || '');
} catch {
return null;
} finally {
if (clone) {
if (typeof clone.remove === 'function') clone.remove();
else clone.parentNode?.removeChild(clone);
}
}
}
}
const THEME_ATTRS = ['data-theme', 'data-mode', 'data-color-scheme', 'data-bs-theme'];
const COLOR_PROPERTIES = new Set([
'color',
'backgroundColor',
'borderColor',
'borderTopColor',
'borderRightColor',
'borderBottomColor',
'borderLeftColor',
'outlineColor',
'textDecorationColor',
'caretColor',
'accentColor',
'fill',
'stroke',
]);
function isColorProperty(cssProperty) {
return COLOR_PROPERTIES.has(cssProperty);
}
function schemeFromToken(value) {
const v = String(value || '').toLowerCase();
if (!v) return null;
const hasDark = /\bdark\b/.test(v);
const hasLight = /\blight\b/.test(v);
if (hasDark && hasLight) return null;
if (hasDark) return 'dark';
if (/\blight\b/.test(v)) return 'light';
return null;
}
function detectColorScheme(doc, win) {
let usesDarkVariant = false;
try {
usesDarkVariant = Boolean(doc?.querySelector?.('[class*="dark:"]'));
} catch {}
const nodes = [doc?.documentElement, doc?.body].filter(Boolean);
for (const node of nodes) {
try {
if (node.classList?.contains('dark')) return { scheme: 'dark', source: 'class', usesDarkVariant };
if (node.classList?.contains('light')) return { scheme: 'light', source: 'class', usesDarkVariant };
} catch {}
}
for (const node of nodes) {
for (const attr of THEME_ATTRS) {
const s = schemeFromToken(node.getAttribute?.(attr));
if (s) return { scheme: s, source: 'attribute', usesDarkVariant };
}
}
const styleScheme = schemeFromToken(doc?.documentElement?.style?.colorScheme);
if (styleScheme) {
return { scheme: styleScheme, source: 'style', usesDarkVariant };
}
try {
if (win?.matchMedia?.('(prefers-color-scheme: dark)')?.matches) {
return { scheme: 'dark', source: 'media', usesDarkVariant };
}
} catch {}
return { scheme: 'light', source: 'default', usesDarkVariant };
}
function hasDarkVariant(intent) {
const parts = String(intent || '').split(':');
return parts.slice(0, -1).includes('dark');
}
function withDarkVariant(intent) {
if (!intent) return intent;
return hasDarkVariant(intent) ? intent : `dark:${intent}`;
}
function resolveSchemeForEdit(cssProperty, intent, detection) {
if (detection.scheme !== 'dark' || !isColorProperty(cssProperty)) {
return { tailwindIntent: intent };
}
return {
colorScheme: 'dark',
tailwindIntent: intent && detection.usesDarkVariant ? withDarkVariant(intent) : intent,
};
}
class SessionStoreStyleRecords extends SessionStoreStatePreview {
static detectPageColorScheme() {
try {
if (typeof document === 'undefined') return { scheme: 'light', source: 'default', usesDarkVariant: false };
return detectColorScheme(document, typeof window !== 'undefined' ? window : undefined);
} catch {
return { scheme: 'light', source: 'default', usesDarkVariant: false };
}
}
recordStyleChange(el, cssProperty, newValue, options = {}, replayedBreakpointWidth) {
if (!el || !el.style || el.isConnected === false) return;
const previousInline = el.style[cssProperty] || '';
const record = this.ensureRecord(el);
const flagsBefore = [...record.canvasActions];
const stateTarget = options.stateTarget || record.behaviorContext?.activeStateTarget || 'default';
const explicitFixedSize = options.responsiveGuard?.guardType === 'none';
const isGeometryEdit = stateTarget === 'default' && options.actionType !== 'style-changed';
const geometryKey =
!isGeometryEdit ? undefined
: cssProperty === 'width' ? 'width'
: cssProperty === 'height' || cssProperty === 'minHeight' ? 'height' : undefined;
const previousGeometryEntry = geometryKey ? record.geometryDiff?.[geometryKey] : undefined;
const autoInline = {};
const autoStyleDiffKeys = [];
const specifiedSize = explicitFixedSize && geometryKey && el.computedStyleMap?.().get(cssProperty)?.toString();
const computedBefore = specifiedSize || normalizeFlexAlignmentValue(cssProperty, this.readBaseComputed(el, cssProperty));
const existingDiff =
stateTarget === 'default'
? record.styleDiff[cssProperty] || record.cascadeDiffs?.default?.[cssProperty]
: record.cascadeDiffs?.[stateTarget]?.[cssProperty];
const projectVariable = options.tokenName?.startsWith('--') && newValue === `var(${options.tokenName})`;
const schemeDetection = !projectVariable && isColorProperty(cssProperty) ? SessionStoreStyleRecords.detectPageColorScheme() : null;
const isDarkEdit = schemeDetection?.scheme === 'dark';
const callerIntent =
options.tailwindIntent && schemeDetection
? resolveSchemeForEdit(cssProperty, options.tailwindIntent, schemeDetection).tailwindIntent
: options.tailwindIntent;
if (
isDarkEdit &&
!this.isPerformingRedo &&
existingDiff &&
!existingDiff.isPreloaded &&
existingDiff.colorScheme === 'dark' &&
existingDiff.after === newValue &&
(!callerIntent || callerIntent === existingDiff.tailwindIntent)
) {
return;
}
if (
!this.isPerformingRedo &&
existingDiff &&
!existingDiff.isPreloaded &&
existingDiff.after === newValue &&
(!options.tailwindIntent || options.tailwindIntent === existingDiff.tailwindIntent)
) {
return;
}
if (
!this.isPerformingRedo &&
!existingDiff &&
stateTarget === 'default' &&
typeof newValue === 'string' &&
newValue.trim() !== '' &&
newValue.trim() === String(computedBefore || '').trim()
) {
return;
}
if (
!this.isPerformingRedo &&
!isDarkEdit &&
stateTarget === 'default' &&
existingDiff?.isPreloaded &&
typeof newValue === 'string' &&
newValue.trim() === String(existingDiff.after ?? '').trim()
) {
return;
}
const baseDiffForBefore = stateTarget !== 'default' ? record.cascadeDiffs?.default?.[cssProperty] : undefined;
const originalBefore = existingDiff
? existingDiff.before
: baseDiffForBefore?.after || computedBefore || previousInline;
record.cascadeDiffs = record.cascadeDiffs || {};
record.cascadeDiffs[stateTarget] = record.cascadeDiffs[stateTarget] || {};
const detectedToken =
options.tokenName ||
((cssProperty === 'backgroundColor' || cssProperty === 'color' || cssProperty === 'borderColor') &&
newValue.startsWith('#')
? SessionStoreTailwind.findTailwindToken(newValue, cssProperty)?.token
: undefined);
const isExact =
options.exactValueRequested ??
(this.designFidelity === 'exact-pixel' || (detectedToken ? false : SessionStoreTailwind.isNonGridPixelValue(newValue)));
const primaryRole = record.componentStack[0]?.atomicRole || 'atom';
const TOKEN_PREFIX = { backgroundColor: 'bg', color: 'text', borderColor: 'border' };
const tokenIntent = projectVariable
? `[${cssProperty.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`)}:${newValue}]`
: detectedToken && TOKEN_PREFIX[cssProperty] ? `${TOKEN_PREFIX[cssProperty]}-${detectedToken}` : undefined;
let twIntent =
options.tailwindIntent ||
tokenIntent ||
SessionStoreTailwind.inferTailwindIntent(cssProperty, newValue, stateTarget, {
atomicRole: primaryRole,
preserveFixedSize: explicitFixedSize,
});
const stateVariantPrefixes = stateTarget === 'open' ? ['open:', 'data-[state=open]:'] : [`${stateTarget}:`];
if (twIntent && stateTarget !== 'default' && !stateVariantPrefixes.some((pre) => twIntent.startsWith(pre))) {
twIntent = `${stateTarget}:${twIntent}`;
}
if (twIntent && !options.tailwindIntent) {
const baseIntent = stateTarget !== 'default' ? record.cascadeDiffs?.default?.[cssProperty]?.tailwindIntent : undefined;
if (
SessionStoreTailwind.isImportantTailwindIntent(existingDiff?.tailwindIntent) ||
SessionStoreTailwind.isImportantTailwindIntent(baseIntent)
) {
twIntent = SessionStoreTailwind.markTailwindImportant(twIntent);
}
}
if (schemeDetection && isDarkEdit) {
twIntent = resolveSchemeForEdit(cssProperty, twIntent, schemeDetection).tailwindIntent;
}
const diffEntry = {
before: originalBefore,
after: newValue,
tailwindIntent: twIntent,
tokenName: detectedToken,
exactValueRequested: isExact,
stateTarget: stateTarget !== 'default' ? stateTarget : undefined,
inheritedFromBase: false,
isPreloaded: false,
...(isDarkEdit ? { colorScheme: 'dark'} : {}),
};
const isRevert =
Boolean(existingDiff) &&
!existingDiff.isPreloaded &&
normalizeFlexAlignmentValue(cssProperty, String(newValue ?? '').trim()) ===
normalizeFlexAlignmentValue(cssProperty, String(existingDiff.before ?? '').trim());
if (isRevert) {
delete record.cascadeDiffs[stateTarget][cssProperty];
delete record.styleDiff[stateTarget === 'default' ? cssProperty : `${stateTarget}:${cssProperty}`];
this.resetInlineIfUnused(el, record, cssProperty);
} else {
record.cascadeDiffs[stateTarget][cssProperty] = diffEntry;
if (stateTarget === 'default') {
record.styleDiff[cssProperty] = diffEntry;
} else {
record.styleDiff[`${stateTarget}:${cssProperty}`] = diffEntry;
}
}
if (['transitionProperty', 'transitionDuration', 'transitionTimingFunction', 'transition'].includes(cssProperty)) {
try {
const propDiff = record.cascadeDiffs?.[stateTarget]?.transitionProperty || record.cascadeDiffs?.default?.transitionProperty;
const prop = propDiff ? SessionStoreStatePreview.toInlinePreviewValue('transitionProperty', propDiff) : 'all';
const dur = record.cascadeDiffs?.[stateTarget]?.transitionDuration?.after || record.cascadeDiffs?.default?.transitionDuration?.after || '200ms';
const ease = record.cascadeDiffs?.[stateTarget]?.transitionTimingFunction?.after || record.cascadeDiffs?.default?.transitionTimingFunction?.after || 'ease-in-out';
el.style.transition = SessionStoreStatePreview.buildTransitionShorthand(prop, dur, ease);
} catch {}
}
if (
!isRevert &&
['padding', 'paddingTop', 'paddingBottom', 'margin', 'marginTop', 'marginBottom', 'width', 'height', 'minWidth', 'minHeight', 'maxWidth', 'maxHeight'].includes(cssProperty) &&
typeof window !== 'undefined' &&
typeof window.getComputedStyle === 'function'
) {
try {
const compDisplay = window.getComputedStyle(el).display;
if (compDisplay === 'inline') {
autoInline.display = el.style.display || '';
el.style.display = 'inline-block';
}
} catch {}
}
if (!isRevert && cssProperty === 'borderWidth' && newValue !== '0px' && newValue !== '0') {
if (!record.cascadeDiffs[stateTarget]?.borderStyle && !el.style.borderStyle) {
autoInline.borderStyle = '';
el.style.borderStyle = 'solid';
}
}
const isRadiusProperty = [
'borderRadius',
'borderTopLeftRadius',
'borderTopRightRadius',
'borderBottomRightRadius',
'borderBottomLeftRadius',
].includes(cssProperty);
if (
!isRevert &&
isRadiusProperty &&
newValue !== '0px' &&
newValue !== '0' &&
typeof window !== 'undefined' &&
typeof window.getComputedStyle === 'function' &&
el.children &&
el.children.length > 0
) {
try {
const comp = window.getComputedStyle(el);
if (comp.overflow === 'visible' && !el.style.overflow) {
autoInline.overflow = '';
el.style.overflow = 'hidden';
if (!record.styleDiff.overflow) {
record.styleDiff.overflow = {
before: comp.overflow,
after: 'hidden',
tailwindIntent: 'overflow-hidden',
stateTarget,
};
autoStyleDiffKeys.push('overflow');
}
}
} catch {}
}
this.applyStatePreview(el, record.behaviorContext.activeStateTarget);
if (!isRevert) this.addActionFlag(record, options.actionType || 'style-changed');
if (isRevert) {
const siblingProp = cssProperty === 'height' ? 'minHeight' : cssProperty === 'minHeight' ? 'height' : null;
if (geometryKey && record.geometryDiff && !(siblingProp && record.styleDiff[siblingProp])) {
delete record.geometryDiff[geometryKey];
if (Object.keys(record.geometryDiff).length === 0) delete record.geometryDiff;
}
if (Object.keys(record.styleDiff).length === 0) {
record.canvasActions = record.canvasActions.filter((a) => a !== 'style-changed');
}
const g = record.geometryDiff;
if (
geometryKey &&
(!g || (!g.width && !g.height && !g.anchorCompensation)) &&
!record.styleDiff.gridColumn &&
!record.styleDiff.gridRow
) {
record.canvasActions = record.canvasActions.filter((a) => a !== 'resized');
}
} else if (geometryKey) {
record.geometryDiff = record.geometryDiff || {};
const numMatch = newValue.match(/^(\d+(?:\.\d+)?)px$/);
const px = numMatch ? parseFloat(numMatch[1]) : 0;
if (cssProperty === 'width') {
const parentW = el.parentElement?.getBoundingClientRect().width || 0;
const elW = el.getBoundingClientRect().width;
const isResponsiveGuardApplied = px > 340 && primaryRole !== 'atom';
record.geometryDiff.width = {
before: originalBefore,
after: newValue,
matchesParentWidth: parentW > 0 && Math.abs(parentW - elW) <= 4,
exactValueRequested: isExact,
tailwindIntent: twIntent,
anchorCompensated: options.anchorCompensated,
responsiveGuard: options.responsiveGuard || (isResponsiveGuardApplied ? {
applied: true,
guardType: 'max-width',
breakpointSafe: true,
warningNote: 'Largura > 340px adaptada para fluidez responsiva (w-full max-w-*)',
} : undefined),
};
} else {
const isMinHeightGuard = cssProperty === 'minHeight' || Boolean(numMatch && primaryRole !== 'atom');
record.geometryDiff.height = {
before: originalBefore,
after: newValue,
exactValueRequested: isExact,
tailwindIntent: twIntent,
anchorCompensated: options.anchorCompensated,
responsiveGuard: options.responsiveGuard || (isMinHeightGuard ? {
applied: true,
guardType: 'min-height',
breakpointSafe: true,
warningNote: 'Altura adaptada para min-height prevenindo corte de conteúdo (overflow)',
} : undefined),
};
}
this.addActionFlag(record, 'resized');
}
record.accessibilityCheck = this.computeContrast(el);
const previousBreakpointWidth = record.computedContext?.activeBreakpointWidth;
const breakpointWidth = replayedBreakpointWidth ?? window.innerWidth;
if (record.computedContext) record.computedContext.activeBreakpointWidth = breakpointWidth;
this.undoStack.push({
element: el,
selectorPath: buildDeterministicSelector(el),
type: 'style',
cssProperty,
previousInlineValue: previousInline,
newValue,
previousDiffEntry: existingDiff ? { ...existingDiff } : undefined,
breakpointWidth,
previousBreakpointWidth,
styleOptions: { ...options, stateTarget },
...SessionStoreRecords.flagDelta(flagsBefore, record.canvasActions),
geometryKey,
previousGeometryEntry,
autoInline: Object.keys(autoInline).length > 0 ? autoInline : undefined,
autoStyleDiffKeys: autoStyleDiffKeys.length > 0 ? autoStyleDiffKeys : undefined,
});
if (!this.isPerformingRedo) {
this.redoStack = [];
}
this.persistToLocalStorage();
this.emitChange();
}
recordAnchorCompensation(el, deltaX, deltaY, axes, method = 'margin') {
const record = this.ensureRecord(el);
record.geometryDiff = record.geometryDiff || {};
record.geometryDiff.anchorCompensation = {
deltaX,
deltaY,
axes,
method,
};
this.addActionFlag(record, 'resized');
this.emitChange();
}
recordGridSpan(el, type, span, totalTracks, options = {}) {
const cssPropName = type === 'column' ? 'gridColumn' : 'gridRow';
{
const existing = this.records.get(el)?.styleDiff?.[cssPropName];
const computedVal =
typeof window !== 'undefined' ? String((window.getComputedStyle(el))[cssPropName] || '') : '';
if (!existing && span === 1 && /^auto(\s*\/\s*auto)?$/.test(computedVal.trim())) {
return;
}
}
const record = this.ensureRecord(el);
record.geometryDiff = record.geometryDiff || {};
const tailwindIntent =
type === 'column'
? span >= totalTracks
? 'col-span-full'
: span === 1
? 'col-auto'
: `col-span-${span}`
: span >= totalTracks
? 'row-span-full'
: span === 1
? 'row-auto'
: `row-span-${span}`;
record.geometryDiff.gridSpan = {
type,
span,
totalTracks,
tailwindIntent,
};
const cssProp = type === 'column' ? 'gridColumn' : 'gridRow';
const cssVal = span >= totalTracks ? '1 / -1' : span === 1 ? 'auto' : `span ${span}`;
this.recordStyleChange(el, cssProp, cssVal, {
actionType: 'resized',
exactValueRequested: options.exactValueRequested ?? false,
tailwindIntent,
});
}
recordAspectRatioLocked(el, locked) {
const record = this.ensureRecord(el);
record.geometryDiff = record.geometryDiff || {};
record.geometryDiff.aspectRatioLocked = locked;
this.emitChange();
}
}
class SessionStoreTextLayoutRecords extends SessionStoreStyleRecords {
recordTextChange(el, originalText, newText, details) {
if (originalText === newText && (details?.originalHtml === undefined || details.originalHtml === details.currentHtml)) {
return;
}
const record = this.ensureRecord(el);
const existing = record.textDiff;
const flagsBefore = [...record.canvasActions];
const hasPreserved = Boolean(details?.preservedChildren && details.preservedChildren.length > 0);
const hasInterp = Boolean(details?.hasInterpolations);
let suggested = details?.suggestedReplacement;
if (!suggested) {
if (hasPreserved) {
const firstIcon = details?.preservedChildren?.find((c) => c.type === 'icon');
const iconName = firstIcon?.fiberComponentName || (firstIcon?.tagName ? `<${firstIcon.tagName} />` : 'ícone filho');
suggested = `Substitua cirurgicamente apenas o nó de texto '${originalText.trim()}' por '${newText.trim()}', preservando o ${iconName} e a integridade de tags JSX filhas.`;
} else if (hasInterp) {
suggested = `Preserve as interpolações dinâmicas JSX ({...}) intactas, substituindo apenas a parte estática do texto '${originalText.trim()}' por '${newText.trim()}'.`;
} else {
suggested = `Substitua o texto '${originalText.trim()}' por '${newText.trim()}'.`;
}
}
const revertsToOriginal =
Boolean(existing?.changed) &&
existing.original === newText &&
(existing.originalHtml === undefined || details?.currentHtml === undefined || existing.originalHtml === details.currentHtml);
if (revertsToOriginal) {
delete record.textDiff;
record.canvasActions = record.canvasActions.filter((a) => a !== 'text-edited');
this.pushTextUndo(el, record, existing, flagsBefore, originalText, newText, details);
return;
}
record.textDiff = {
changed: true,
original: existing ? existing.original : originalText,
current: newText,
originalHtml: existing?.originalHtml ?? details?.originalHtml,
currentHtml: details?.currentHtml,
hasPreservedChildren: hasPreserved,
preservedChildren: details?.preservedChildren || existing?.preservedChildren || [],
hasInterpolations: hasInterp,
interpolationHints: details?.interpolationHints || existing?.interpolationHints || [],
richTextTags: details?.richTextTags || existing?.richTextTags || [],
suggestedReplacement: suggested,
};
if (record.listContext.isLikelyListItem) {
record.listContext.listScope = 'single-item';
}
this.addActionFlag(record, 'text-edited');
this.pushTextUndo(el, record, existing, flagsBefore, originalText, newText, details);
}
pushTextUndo(el, record, previousTextDiff, flagsBefore, originalText, newText, details) {
this.undoStack.push({
element: el,
selectorPath: buildDeterministicSelector(el),
type: 'text',
previousText: originalText,
newText,
previousHtml: details?.originalHtml,
newHtml: details?.currentHtml,
textDetails: details,
previousTextDiff,
...SessionStoreRecords.flagDelta(flagsBefore, record.canvasActions),
});
if (!this.isPerformingRedo) {
this.redoStack = [];
}
this.persistToLocalStorage();
this.emitChange();
}
recordNudgeOffset(el, deltaX, deltaY, exactValueRequested, override) {
const record = this.ensureRecord(el);
record.geometryDiff = record.geometryDiff || {};
if (!override) {
const totalFromDiff = (prop, fallback) => {
const d = record.styleDiff[prop];
if (!d || !/px$/.test(String(d.after)) || !/px$/.test(String(d.before))) return fallback;
const a = parseFloat(d.after);
const b = parseFloat(d.before);
return Number.isFinite(a) && Number.isFinite(b) ? a - b : fallback;
};
deltaX = totalFromDiff('marginLeft', deltaX);
deltaY = totalFromDiff('marginTop', deltaY);
}
const toTw = (prefix, px) => {
if (px === 0) return '';
const unit = px / 4;
return Number.isInteger(unit) && unit > 0 ? `${prefix}-${unit}` : `${prefix}-[${px}px]`;
};
let layoutTranslation = override?.layoutTranslation || 'margin';
let suggestedCss = override?.suggestedCss;
let suggestedParentCss = override?.suggestedParentCss;
let autoMarginDirection = override?.autoMarginDirection;
let gapValuePx = override?.gapValuePx;
const parent = el.parentElement;
if (!override?.layoutTranslation && parent && parent !== document.body) {
const parentComputed = window.getComputedStyle(parent);
const isFlex = parentComputed.display.includes('flex');
const isGrid = parentComputed.display.includes('grid');
const flexDir = parentComputed.flexDirection;
const isRow = isGrid || (isFlex && !flexDir.startsWith('column'));
const isColumn = isFlex && flexDir.startsWith('column');
const siblings = Array.from(parent.children).filter(
(c) => c instanceof HTMLElement && c !== el && c.id !== 'ajeito-root'
);
const elRect = el.getBoundingClientRect();
const parentRect = parent.getBoundingClientRect();
if (isFlex) {
if (isRow && deltaX > 0) {
const padRight = parseFloat(parentComputed.paddingRight || '0') || 0;
const distRight = parentRect.right - elRect.right - padRight;
if (distRight <= 24 && deltaX >= 16) {
layoutTranslation = 'auto-margin';
autoMarginDirection = 'left';
suggestedCss = 'ml-auto';
}
} else if (isRow && deltaX < 0) {
const padLeft = parseFloat(parentComputed.paddingLeft || '0') || 0;
const distLeft = elRect.left - parentRect.left - padLeft;
if (distLeft <= 24 && deltaX <= -16) {
layoutTranslation = 'auto-margin';
autoMarginDirection = 'right';
suggestedCss = 'mr-auto';
}
} else if (isColumn && deltaY > 0) {
const padBottom = parseFloat(parentComputed.paddingBottom || '0') || 0;
const distBottom = parentRect.bottom - elRect.bottom - padBottom;
if (distBottom <= 24 && deltaY >= 16) {
layoutTranslation = 'auto-margin';
autoMarginDirection = 'top';
suggestedCss = 'mt-auto';
}
} else if (isColumn && deltaY < 0) {
const padTop = parseFloat(parentComputed.paddingTop || '0') || 0;
const distTop = elRect.top - parentRect.top - padTop;
if (distTop <= 24 && deltaY <= -16) {
layoutTranslation = 'auto-margin';
autoMarginDirection = 'bottom';
suggestedCss = 'mb-auto';
}
}
}
if (layoutTranslation === 'margin' && (isFlex || isGrid) && siblings.length >= 1) {
if (isRow && Math.abs(deltaX) >= 4) {
const curGap = parseFloat(parentComputed.columnGap || parentComputed.gap || '0') || 0;
const snap = (v) => (exactValueRequested ? Math.round(v) : Math.round(v / 4) * 4);
const nextGap = Math.max(0, snap(curGap + Math.abs(deltaX)));
const unit = nextGap / 4;
const cls = Number.isInteger(unit) && unit > 0
? (isGrid ? `gap-${unit}` : `gap-x-${unit}`)
: (isGrid ? `gap-[${nextGap}px]` : `gap-x-[${nextGap}px]`);
layoutTranslation = 'gap';
gapValuePx = nextGap;
suggestedParentCss = cls;
suggestedCss = cls;
} else if (isColumn && Math.abs(deltaY) >= 4) {
const curGap = parseFloat(parentComputed.rowGap || parentComputed.gap || '0') || 0;
const snap = (v) => (exactValueRequested ? Math.round(v) : Math.round(v / 4) * 4);
const nextGap = Math.max(0, snap(curGap + Math.abs(deltaY)));
const unit = nextGap / 4;
const cls = Number.isInteger(unit) && unit > 0
? `gap-y-${unit}`
: `gap-y-[${nextGap}px]`;
layoutTranslation = 'gap';
gapValuePx = nextGap;
suggestedParentCss = cls;
suggestedCss = cls;
}
}
}
if (!suggestedCss) {
suggestedCss = [toTw('mt', Math.round(deltaY)), toTw('ml', Math.round(deltaX))]
.filter(Boolean)
.join(' ') || 'mt-0';
}
const nudgeResult = {
deltaX: Math.round(deltaX),
deltaY: Math.round(deltaY),
suggestedCss,
exactValueRequested,
layoutTranslation,
suggestedParentCss,
autoMarginDirection,
gapValuePx,
};
record.geometryDiff.nudgeOffset = nudgeResult;
this.addActionFlag(record, 'drag-nudged');
this.persistToLocalStorage();
this.emitChange();
return nudgeResult;
}
static flipAnimations = new WeakMap();
static async animateFlip(container, mutateFn, duration = 260) {
if (typeof window === 'undefined' || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
mutateFn();
return;
}
const firstRects = new Map();
for (const child of Array.from(container.children)) {
if (child instanceof HTMLElement && child.id !== 'ajeito-root' && typeof child.animate === 'function') {
firstRects.set(child, child.getBoundingClientRect());
}
}
const active = SessionStoreTextLayoutRecords.flipAnimations;
for (const child of firstRects.keys()) active.get(child)?.cancel();
mutateFn();
const finished = [];
const offsets = Array.from(firstRects, ([child, first]) => {
const last = child.getBoundingClientRect();
return { child, dx: first.left - last.left, dy: first.top - last.top };
});
for (const { child, dx, dy } of offsets) {
if (Math.abs(dx) <= 0.5 && Math.abs(dy) <= 0.5) continue;
const animation = child.animate(
[{ translate: `${dx}px ${dy}px`, composite: 'add' }, { translate: '0px 0px', composite: 'add' }],
{ duration, easing: 'cubic-bezier(0.2, 0, 0, 1)' },
);
active.set(child, animation);
finished.push(animation.finished.catch(() => {}).then(() => {
if (active.get(child) === animation) active.delete(child);
}));
}
await Promise.all(finished);
}
recordReorderInParent(el, parent, previousIndex, newIndex) {
if (previousIndex === newIndex) return;
const previousSibling = el.nextSibling;
const siblings = Array.from(parent.children).filter(
(c) => c instanceof HTMLElement && c.id !== 'ajeito-root'
);
const targetSibling = siblings[newIndex];
if (!targetSibling) return;
if (this.structureDraft?.originalPreviewOrder(parent)) {
const before = newIndex > previousIndex ? targetSibling.nextElementSibling : targetSibling;
this.recordStructureEdit({ type: 'move', targets: [el], parent, before: before instanceof HTMLElement ? before : null });
return;
}
const elPos = siblings.indexOf(el);
const previousSiblingIndex = elPos >= 0 ? (elPos < siblings.length - 1 ? elPos : -1) : undefined;
const listCtx = SelectionEngine.detectListContext(el);
const fiber = findReactFiberOnElement(el);
const itemKey = fiber && fiber.key != null ? String(fiber.key) : null;
const siblingKeys = siblings.map((s) => {
const fib = findReactFiberOnElement(s);
return fib && fib.key != null ? String(fib.key) : null;
});
const hasAnyKeys = siblingKeys.some((k) => k !== null);
const isMapList = listCtx.isLikelyListItem || hasAnyKeys;
const record = this.ensureRecord(el);
const previousLayoutAction = record.layoutAction;
if (!this.originalChildOrders.has(parent)) {
this.originalChildOrders.set(parent, Array.from(parent.childNodes));
}
SessionStoreTextLayoutRecords.animateFlip(parent, () => {
if (newIndex > previousIndex) {
parent.insertBefore(el, targetSibling.nextSibling);
} else {
parent.insertBefore(el, targetSibling);
}
});
const flagsBefore = [...record.canvasActions];
record.layoutAction = {
type: 'reorder-in-parent',
previousIndex,
newIndex,
parentSelector: buildDeterministicSelector(parent),
isMapList,
itemKey,
siblingKeys: hasAnyKeys ? siblingKeys : undefined,
suggestedAction: isMapList
? `Reordenar item de índice ${previousIndex} (${itemKey ? `key: "${itemKey}"` : 'item'}) para índice ${newIndex} no array de dados do .map()`
: `Mover nó JSX de índice ${previousIndex} para índice ${newIndex} no container pai`,
};
if (isMapList) {
record.listContext.isLikelyListItem = true;
record.listContext.itemIndex = newIndex;
record.listContext.isMapIteration = true;
record.listContext.itemKey = itemKey;
}
this.addActionFlag(record, 'reordered');
this.undoStack.push({
element: el,
selectorPath: record.selectorPath,
type: 'reorder',
parent,
parentSelector: buildDeterministicSelector(parent),
previousIndex,
newIndex,
previousSibling,
previousSiblingIndex,
previousLayoutAction,
targetSibling: newIndex > previousIndex ? targetSibling.nextSibling : targetSibling,
...SessionStoreRecords.flagDelta(flagsBefore, record.canvasActions),
});
if (!this.isPerformingRedo) {
this.redoStack = [];
}
this.persistToLocalStorage();
this.emitChange();
}
}
const COMPONENT_ATTRIBUTE = 'data-ajeito-props';
const SLOT_ATTRIBUTE = 'data-ajeito-slot';
const PROP_NAME = /^[a-zA-Z][\w-]{0,63}$/;
const DATA_ATTRIBUTE = /^data-(?!ajeito-)[a-z][a-z0-9-]{0,63}$/;
const TEXT_TAG = /^(a|b|button|code|div|em|h[1-6]|label|p|small|span|strong)$/;
const VISIBILITY_TAG = /^(a|b|button|code|div|em|h[1-6]|i|img|label|p|small|span|strong|svg|ul|ol|li|section|aside|header|footer|figure)$/;
function readSlot(owner, name) {
const candidates = [owner, ...Array.from(owner.querySelectorAll(`[${SLOT_ATTRIBUTE}]`))];
const slots = candidates.filter((node) => node.getAttribute(SLOT_ATTRIBUTE) === name && node.closest(`[${COMPONENT_ATTRIBUTE}]`) === owner);
return slots.length === 1 ? slots[0] : undefined;
}
function findComponentVariantOwner(element) {
if (element.getRootNode() !== element.ownerDocument || element.closest('#ajeito-root')) return null;
const owner = element.closest(`[${COMPONENT_ATTRIBUTE}]`);
return owner instanceof HTMLElement ? owner : null;
}
function readComponentFields(owner) {
const raw = owner.getAttribute(COMPONENT_ATTRIBUTE);
if (!raw || raw.length > 16384) return [];
let config;
try { config = JSON.parse(raw); } catch { return []; }
if (!config || typeof config !== 'object' || Array.isArray(config)) return [];
const fields = [];
for (const [prop, descriptor] of Object.entries(config).slice(0, 32)) {
if (!PROP_NAME.test(prop) || !descriptor || typeof descriptor !== 'object') continue;
const { type, attribute, slot, options } = descriptor;
const label = typeof descriptor.label === 'string' && descriptor.label.trim() ? descriptor.label.slice(0, 100) : prop;
if (type === 'choice' && typeof attribute === 'string' && DATA_ATTRIBUTE.test(attribute) &&
options && typeof options === 'object' && !Array.isArray(options)) {
const choices = Object.entries(options).slice(0, 64).filter((entry) =>
entry[0].length > 0 && entry[0].length <= 100 && typeof entry[1] === 'string' && entry[1].length <= 100);
if (choices.length) fields.push({ prop, label, type, element: owner, attribute, options: choices });
} else if (type === 'boolean' && typeof attribute === 'string' && (DATA_ATTRIBUTE.test(attribute) ||
(attribute === 'disabled' && /^(button|input|select|textarea|fieldset|optgroup|option)$/.test(owner.localName)))) {
fields.push({ prop, label, type, element: owner, attribute });
} else if ((type === 'text' || type === 'visibility') && typeof slot === 'string' && PROP_NAME.test(slot)) {
const target = readSlot(owner, slot);
if (!target) continue;
if (type === 'text' && (!TEXT_TAG.test(target.localName) || target.childElementCount ||
target.hasAttribute('contenteditable') || (target instanceof HTMLElement && target.isContentEditable))) continue;
if (type === 'visibility' && (!VISIBILITY_TAG.test(target.localName) || target.getAttribute('hidden') === 'until-found')) continue;
fields.push({ prop, label, type, element: target, slot });
}
}
return fields.filter((field) => fields.filter((other) => field.element === other.element &&
(field.attribute ? field.attribute === other.attribute : field.type === other.type && field.slot === other.slot)).length === 1);
}
function readComponentValue(field) {
if (field.type === 'choice') return field.element.getAttribute(field.attribute);
if (field.type === 'text') return field.element.textContent || '';
return field.type === 'visibility' ? !field.element.hasAttribute('hidden') : field.element.hasAttribute(field.attribute);
}
function componentPresenceAttribute(field) {
if (field.type === 'visibility') return 'hidden';
if (field.type === 'boolean') return field.attribute;
}
function writeComponentValue(field, value, restore = false, presenceValue = '') {
if (field.type === 'choice') {
if (value !== null && (typeof value !== 'string' || (!restore && !field.options?.some(([option]) => option === value)))) return false;
if (value === null) field.element.removeAttribute(field.attribute);
else field.element.setAttribute(field.attribute, value);
} else if (field.type === 'text') {
if (typeof value !== 'string' || (!restore && value.length > 500)) return false;
const [text, ...remaining] = Array.from(field.element.childNodes).filter((node) => node.nodeType === 3);
if (text) {
text.nodeValue = value;
for (const node of remaining) node.nodeValue = '';
} else if (value) {
field.element.appendChild(field.element.ownerDocument.createTextNode(value));
}
} else {
if (typeof value !== 'boolean') return false;
const attribute = componentPresenceAttribute(field);
const present = field.type === 'visibility' ? !value : value;
if (!present) field.element.removeAttribute(attribute);
else if (!field.element.hasAttribute(attribute)) field.element.setAttribute(attribute, presenceValue);
}
return true;
}
class SessionStoreComponentRecords extends SessionStoreTextLayoutRecords {
componentPresenceValues = new WeakMap();
prepareDuplicateBaseline(source, copy) {
const inline = this.getDuplicateBaselineStyle(source);
if (inline !== undefined) {
if (inline) copy.setAttribute('style', inline);
else copy.removeAttribute('style');
}
for (const change of this.records.get(source)?.componentPropsDiff || []) {
const original = this.findComponentField(source, change);
const field = this.findComponentField(copy, change, true);
if (!original || !field) continue;
const presence = componentPresenceAttribute(field);
const previousValue = presence && this.componentPresenceValues.get(original.element)?.get(presence);
writeComponentValue(field, change.before, true, previousValue || '');
}
}
recordComponentChange(el, prop, after) {
if (!el.isConnected || findComponentVariantOwner(el) !== el) return false;
const field = readComponentFields(el).find((item) => item.prop === prop);
if (!field) return false;
const previous = readComponentValue(field);
if (previous === after) return false;
const { type, attribute, slot } = field;
const existing = this.records.get(el)?.componentPropsDiff?.find((item) =>
item.prop === prop && item.type === type && item.attribute === attribute && item.slot === slot && item.after === previous);
const change = { prop, type, before: existing ? existing.before : previous, after, attribute, slot };
if (!this.applyComponentChange(el, change, after, false)) return false;
this.pushComponentUndo(el, change, previous);
return true;
}
restoreComponentChange(el, change, acceptPreview = false) {
const field = this.findComponentField(el, change);
if (!field || change.after === change.before) return false;
const current = readComponentValue(field);
if (current !== change.before && !(acceptPreview && current === change.after)) return false;
return this.applyComponentChange(el, change, change.after, false);
}
pushComponentUndo(el, change, previous) {
this.undoStack.push({ type: 'component-prop', element: el, componentChange: change, componentPrevious: previous });
if (!this.isPerformingRedo) this.redoStack = [];
this.persistToLocalStorage();
this.emitChange();
}
resetComponentProps(el, changes) {
for (const change of changes) this.applyComponentChange(el, change, change.before, true, change.after);
}
applyComponentChange(el, change, value, restore, expected) {
const field = this.findComponentField(el, change);
if (!field || (expected !== undefined && readComponentValue(field) !== expected)) return false;
const record = this.ensureRecord(el);
const presence = componentPresenceAttribute(field);
const previousValue = presence ? field.element.getAttribute(presence) : null;
const presenceValues = this.componentPresenceValues.get(field.element);
const restoredValue = presence && (restore || value === change.before) ? presenceValues?.get(presence) : undefined;
if (!writeComponentValue(field, value, restore, restoredValue)) return false;
if (presence && previousValue !== null && !field.element.hasAttribute(presence)) {
const removed = presenceValues || new Map();
removed.set(presence, previousValue);
if (!presenceValues) this.componentPresenceValues.set(field.element, removed);
}
this.invalidateComputedStyles();
const current = (record.componentPropsDiff || []).filter((item) => item.prop !== change.prop);
if (value !== change.before) current.push({ ...change, after: value });
if (current.length) record.componentPropsDiff = current;
else delete record.componentPropsDiff;
this.cleanupEmptyRecord(el);
return true;
}
findComponentField(el, change, detached = false) {
if (!change || (!detached && findComponentVariantOwner(el) !== el)) return;
return readComponentFields(el).find((item) => item.prop === change.prop && item.type === change.type &&
item.attribute === change.attribute && item.slot === change.slot);
}
}
class SessionStoreUndoRedo extends SessionStoreComponentRecords {
batchLayoutEdit(edit) {
const start = this.undoStack.length;
this.emitSuppressionDepth++;
try {
edit();
} finally {
this.emitSuppressionDepth--;
const entries = this.undoStack.slice(start);
if (entries.length > 1) {
const group = `layout-${Date.now()}-${Math.random()}`;
for (const entry of entries) entry.group = group;
}
if (entries.length) {
this.persistToLocalStorage();
this.emitChange();
}
}
}
undoLayoutEdit() {
const group = this.undoStack[this.undoStack.length - 1]?.group;
const result = this.undoLastAction();
while (group && this.undoStack[this.undoStack.length - 1]?.group === group) this.undoLastAction();
return result;
}
redoLayoutEdit() {
const group = this.redoStack[this.redoStack.length - 1]?.group;
const result = this.redoLastAction();
while (group && this.redoStack[this.redoStack.length - 1]?.group === group) this.redoLastAction();
return result;
}
undoLastAction() {
const last = this.undoStack.pop();
if (!last) return null;
const restoreFlagsAndGeometry = (rec) => {
if (last.geometryKey) {
if (last.previousGeometryEntry) {
rec.geometryDiff = rec.geometryDiff || {};
rec.geometryDiff[last.geometryKey] = last.previousGeometryEntry;
} else if (rec.geometryDiff) {
delete rec.geometryDiff[last.geometryKey];
if (Object.keys(rec.geometryDiff).length === 0) delete rec.geometryDiff;
}
}
if (last.addedFlags && last.addedFlags.length > 0) {
rec.canvasActions = rec.canvasActions.filter((f) => !last.addedFlags.includes(f));
}
for (const f of last.removedFlags || []) {
if (!rec.canvasActions.includes(f)) rec.canvasActions.push(f);
}
};
if (last.type === 'style' && last.cssProperty) {
const prop = last.cssProperty;
(last.element.style)[prop] = last.previousInlineValue || '';
for (const [p, v] of Object.entries(last.autoInline || {})) {
(last.element.style)[p] = v || '';
}
const rec =
this.records.get(last.element) || (last.previousDiffEntry ? this.ensureRecord(last.element) : undefined);
if (rec) {
if (rec.computedContext && last.previousBreakpointWidth !== undefined) {
rec.computedContext.activeBreakpointWidth = last.previousBreakpointWidth;
}
for (const k of last.autoStyleDiffKeys || []) delete rec.styleDiff[k];
restoreFlagsAndGeometry(rec);
const stateTarget = last.styleOptions?.stateTarget || 'default';
const diffKey = stateTarget === 'default' ? prop : `${stateTarget}:${prop}`;
rec.cascadeDiffs = rec.cascadeDiffs || {};
rec.cascadeDiffs[stateTarget] = rec.cascadeDiffs[stateTarget] || {};
const prev = last.previousDiffEntry;
if (prev) {
rec.cascadeDiffs[stateTarget][prop] = prev;
if (prev.isPreloaded) {
delete rec.styleDiff[diffKey];
} else {
rec.styleDiff[diffKey] = prev;
}
} else {
delete rec.cascadeDiffs[stateTarget][prop];
delete rec.styleDiff[diffKey];
}
if (Object.keys(rec.styleDiff).length > 0) {
this.applyStatePreview(last.element, rec.behaviorContext?.activeStateTarget || 'default');
}
if (last.styleOptions?.actionType === 'drag-nudged' && rec.geometryDiff?.nudgeOffset) {
const hasMarginDiff = ['marginTop', 'marginLeft', 'marginRight', 'marginBottom'].some(
(p) => rec.styleDiff[p]
);
if (hasMarginDiff) {
this.recordNudgeOffset(last.element, 0, 0, Boolean(rec.geometryDiff.nudgeOffset.exactValueRequested));
} else {
delete rec.geometryDiff.nudgeOffset;
if (Object.keys(rec.geometryDiff).length === 0) delete rec.geometryDiff;
rec.canvasActions = rec.canvasActions.filter((a) => a !== 'drag-nudged');
}
}
rec.accessibilityCheck = this.computeContrast(last.element);
this.cleanupEmptyRecord(last.element);
}
} else if (last.type === 'text') {
if (typeof last.previousHtml === 'string') {
last.element.innerHTML = last.previousHtml;
this.structureDraft?.rebindCreatedTree(last.element);
} else if (typeof last.previousText === 'string') {
last.element.textContent = last.previousText;
}
const rec =
this.records.get(last.element) || (last.previousTextDiff ? this.ensureRecord(last.element) : undefined);
if (rec) {
if (last.previousTextDiff) rec.textDiff = last.previousTextDiff;
else delete rec.textDiff;
restoreFlagsAndGeometry(rec);
this.cleanupEmptyRecord(last.element);
}
} else if (last.type === 'component-prop' && last.componentChange && last.componentPrevious !== undefined) {
this.applyComponentChange(last.element, last.componentChange, last.componentPrevious, true, last.componentChange.after);
} else if (last.type === 'structure' && last.structure) {
last.structure.undo();
const index = this.structureDraft.active.indexOf(last.structure);
if (index !== -1) this.structureDraft.active.splice(index, 1);
} else if (last.type === 'reorder' && last.parent) {
const parent = last.parent;
const element = last.element;
let prevSibling = last.previousSibling || null;
if (!prevSibling && last.previousSiblingIndex !== undefined && last.previousSiblingIndex >= 0) {
const others = Array.from(parent.children).filter(
(c) => c !== element && c instanceof HTMLElement && c.id !== 'ajeito-root'
);
prevSibling = others[last.previousSiblingIndex] || null;
}
SessionStoreTextLayoutRecords.animateFlip(parent, () => {
parent.insertBefore(element, prevSibling);
});
const rec = this.records.get(element);
if (rec) {
if (last.previousLayoutAction) rec.layoutAction = last.previousLayoutAction;
else delete rec.layoutAction;
restoreFlagsAndGeometry(rec);
this.cleanupEmptyRecord(element);
}
}
this.redoStack.push(last);
this.persistToLocalStorage();
this.emitChange();
return last.element;
}
rollbackToUndoDepth(depth) {
const target = Number.isFinite(depth) ? Math.max(0, Math.floor(depth)) : Infinity;
if (this.undoStack.length <= target) return;
this.emitSuppressionDepth++;
try {
while (this.undoStack.length > target) {
const redoBefore = this.redoStack.length;
if (!this.undoLastAction()) break;
if (this.redoStack.length > redoBefore) this.redoStack.pop();
}
} finally {
this.emitSuppressionDepth--;
}
this.persistToLocalStorage();
this.emitChange();
}
redoLastAction() {
const entry = this.redoStack.pop();
if (!entry) return null;
if (entry.type !== 'structure' && entry.selectorPath?.startsWith('[data-ajeito-structure=')) {
const element = this.structureDraft.resolve(entry.selectorPath);
if (!element?.isConnected) return null;
entry.element = element;
}
const depth = this.undoStack.length;
this.isPerformingRedo = true;
try {
if (entry.type === 'style' && entry.cssProperty && entry.newValue !== undefined) {
this.recordStyleChange(entry.element, entry.cssProperty, entry.newValue, entry.styleOptions, entry.breakpointWidth);
} else if (entry.type === 'component-prop' && entry.componentChange && entry.componentPrevious !== undefined) {
if (this.applyComponentChange(entry.element, entry.componentChange, entry.componentChange.after, false, entry.componentPrevious)) {
this.undoStack.push(entry);
}
} else if (entry.type === 'text' && typeof entry.newText === 'string') {
if (typeof entry.newHtml === 'string') {
entry.element.innerHTML = entry.newHtml;
this.structureDraft?.rebindCreatedTree(entry.element);
} else {
entry.element.textContent = entry.newText;
}
this.recordTextChange(entry.element, entry.previousText || '', entry.newText, entry.textDetails);
} else if (entry.type === 'structure') {
const structural = entry.structure || (entry.structureData && this.structureDraft.prepare(entry.structureData,
(source, copy) => this.prepareDuplicateBaseline(source, copy)));
if (structural) {
structural.redo();
this.structureDraft.active.push(structural);
this.ensureRecord(structural.anchor);
entry.structure = structural;
entry.element = structural.selection;
this.undoStack.push(entry);
}
} else if (
entry.type === 'reorder' &&
entry.parent &&
entry.previousIndex !== undefined &&
entry.newIndex !== undefined
) {
this.recordReorderInParent(entry.element, entry.parent, entry.previousIndex, entry.newIndex);
}
} finally {
this.isPerformingRedo = false;
}
if (this.undoStack.length > depth && entry.group) this.undoStack[this.undoStack.length - 1].group = entry.group;
this.persistToLocalStorage();
this.emitChange();
return entry.element;
}
}
class SessionStorePersistence extends SessionStoreUndoRedo {
restoreFromLocalStorage(customKey) {
const storage = this.getStorage();
if (!storage) return false;
const key = customKey || this.getStorageKey();
try {
const raw = storage.getItem(key);
if (!raw) return false;
const state = JSON.parse(raw);
if (!state || state.version !== 1) return false;
if (this.structureDraft?.active.length) this.clearSession(true, true);
if (state.sessionId) this.sessionId = state.sessionId;
if (state.designFidelity) this.designFidelity = state.designFidelity;
if (typeof state.userNotes === 'string') this.userNotes = state.userNotes;
if (typeof state.editModeEnabled === 'boolean') this.editModeEnabled = state.editModeEnabled;
const previewOrders = new Map();
if (Array.isArray(state.childOrders) && typeof document !== 'undefined') {
for (const [parent, nodes] of this.originalChildOrders) this.applyChildOrder(parent, nodes);
for (const item of state.childOrders) {
if (!item || typeof item.parentSelector !== 'string' || !Array.isArray(item.order)) continue;
let parent;
try {
parent = document.querySelector(item.parentSelector);
} catch {
continue;
}
if (!parent) continue;
const original = Array.from(parent.childNodes);
if (
item.order.length !== original.length || new Set(item.order).size !== original.length ||
item.order.some((index) => !Number.isInteger(index) || index < 0 || index >= original.length)
) continue;
this.originalChildOrders.set(parent, original);
previewOrders.set(parent, item.order.map((index) => original[index]));
}
}
let restoredCount = 0;
const structureActions = Array.isArray(state.structure) ? state.structure : [];
const pendingStructure = (Array.isArray(state.redoStack) ? state.redoStack : [])
.flatMap((entry) => entry?.type === 'structure' && entry.structureData ? [entry.structureData] : []);
const usesStructureSelectors = structureActions.length > 0 || pendingStructure.length > 0;
const shape = this.structureDraft;
if (usesStructureSelectors && shape) {
const refs = [...structureActions, ...pendingStructure].filter(Boolean).flatMap((action) => [
action.anchor, action.parent, action.before, ...(Array.isArray(action.targets) ? action.targets : []),
]);
shape.rememberReferences([
...refs, ...((state.records || []).map((item) => item?.selectorPath)),
...(state.undoStack || []).flatMap((item) => [item?.selectorPath, item?.parentSelector]),
...(state.redoStack || []).flatMap((item) => [item?.selectorPath, item?.parentSelector]),
]);
for (const [parent, nodes] of previewOrders) this.applyChildOrder(parent, nodes);
for (const action of structureActions) {
const change = shape.prepare(action);
if (!change) continue;
this.ensureRecord(change.anchor);
change.redo();
shape.active.push(change);
restoredCount++;
}
}
if (Array.isArray(state.records) && typeof document !== 'undefined') {
for (const item of state.records) {
if (!item || typeof item !== 'object' || !item.selectorPath) continue;
let el = null;
try {
el = usesStructureSelectors ? shape.resolve(item.selectorPath) : document.querySelector(item.selectorPath);
} catch {}
if (!el) continue;
const rec = this.ensureRecord(el);
rec.targetScope = item.targetScope || 'instance-only';
const editedAt = item.activeBreakpointWidth;
if (typeof editedAt === 'number' && Number.isFinite(editedAt) && editedAt > 0) rec.computedContext.activeBreakpointWidth = editedAt;
if (item.listScope === 'single-item' || item.listScope === 'all-items') {
rec.listContext.listScope = item.listScope;
} else if (item.textDiff?.changed && rec.listContext.isLikelyListItem) {
rec.listContext.listScope = 'single-item';
}
if (item.canvasActions) rec.canvasActions = item.canvasActions;
if (item.geometryDiff) rec.geometryDiff = item.geometryDiff;
if (item.layoutAction) rec.layoutAction = item.layoutAction;
if (item.cascadeDiffs) {
rec.cascadeDiffs = item.cascadeDiffs;
if (typeof item.originalClasses === 'string') {
this.preloadKeys.set(el, `${item.originalClasses}|${getTailwindCustomVersion()}`);
}
}
if (item.styleDiff) rec.styleDiff = item.styleDiff;
if (item.textDiff) rec.textDiff = item.textDiff;
if (item.styleDiff) {
for (const [prop, diff] of Object.entries(item.styleDiff)) {
if (!prop.includes(':') && diff?.after) {
el.style[prop] = diff.after;
}
}
}
if (item.textDiff?.changed) {
if (typeof item.textDiff.currentHtml === 'string') {
el.innerHTML = item.textDiff.currentHtml;
this.structureDraft?.rebindCreatedTree(el);
} else if (typeof item.textDiff.current === 'string') {
el.textContent = item.textDiff.current;
}
}
if (Array.isArray(item.componentPropsDiff)) {
for (const change of item.componentPropsDiff) this.restoreComponentChange(el, change);
}
if (item.cascadeDiffs) {
this.applyStatePreview(el, rec.behaviorContext?.activeStateTarget || 'default');
}
rec.accessibilityCheck = this.computeContrast(el);
restoredCount++;
}
}
const deserializeEntry = (item) => {
if (!item || typeof item !== 'object' || !item.selectorPath) return null;
let el = null;
try {
el = usesStructureSelectors ? shape.resolve(item.selectorPath) : document.querySelector(item.selectorPath);
} catch {}
const structure = item.structureData && shape?.active.find((entry) => entry.data.id === item.structureData?.id);
if (structure) el = structure.selection;
if (!el && item.type === 'structure' && item.structureData) el = shape?.resolve(item.structureData.anchor);
if (!el && usesStructureSelectors && item.selectorPath.startsWith('[data-ajeito-structure=')) el = document.body;
if (!el) return null;
let parent;
if (item.parentSelector) {
try {
parent = (usesStructureSelectors ? shape.resolve(item.parentSelector) : document.querySelector(item.parentSelector)) || undefined;
} catch {}
}
return {
element: el,
group: item.group,
structure: structure || undefined,
structureData: item.structureData,
componentChange: item.componentChange,
componentPrevious: item.componentPrevious,
selectorPath: item.selectorPath,
type: item.type,
cssProperty: item.cssProperty,
previousInlineValue: item.previousInlineValue,
newValue: item.newValue,
styleOptions: item.styleOptions,
previousText: item.previousText,
newText: item.newText,
previousHtml: item.previousHtml,
newHtml: item.newHtml,
textDetails: item.textDetails ?? (typeof item.newHtml === 'string'
? { originalHtml: item.previousHtml, currentHtml: item.newHtml }
: undefined),
previousDiffEntry: item.previousDiffEntry,
breakpointWidth: item.breakpointWidth,
previousBreakpointWidth: item.previousBreakpointWidth,
parent,
parentSelector: item.parentSelector,
previousIndex: item.previousIndex,
newIndex: item.newIndex,
previousSiblingIndex: item.previousSiblingIndex,
previousLayoutAction: item.previousLayoutAction,
addedFlags: item.addedFlags,
removedFlags: item.removedFlags,
geometryKey: item.geometryKey,
previousGeometryEntry: item.previousGeometryEntry,
autoInline: item.autoInline,
autoStyleDiffKeys: item.autoStyleDiffKeys,
previousTextDiff: item.previousTextDiff,
};
};
if (Array.isArray(state.undoStack) && typeof document !== 'undefined') {
this.undoStack = [];
for (const item of state.undoStack) {
const entry = deserializeEntry(item);
if (entry) this.undoStack.push(entry);
}
}
if (Array.isArray(state.redoStack) && typeof document !== 'undefined') {
this.redoStack = [];
for (const item of state.redoStack) {
const entry = deserializeEntry(item);
if (entry) this.redoStack.push(entry);
}
}
if (!usesStructureSelectors) for (const [parent, nodes] of previewOrders) this.applyChildOrder(parent, nodes);
this.emitChange();
return restoredCount > 0 || this.undoStack.length > 0 || this.redoStack.length > 0;
} catch {
return false;
}
}
clearLocalStorage(customKey) {
const storage = this.getStorage();
if (!storage) return;
const key = customKey || this.getStorageKey();
try {
storage.removeItem(key);
if (this.autoPersistenceEnabled && (this.designFidelity !== 'snap-to-system' || !this.editModeEnabled)) {
const prefsOnly = {
version: 1,
sessionId: this.sessionId,
url: typeof window !== 'undefined' && window.location ? window.location.href : '',
timestamp: Date.now(),
designFidelity: this.designFidelity,
userNotes: '',
editModeEnabled: this.editModeEnabled,
records: [],
undoStack: [],
redoStack: [],
};
storage.setItem(key, JSON.stringify(prefsOnly));
}
} catch {}
}
markPayloadSent() {
for (const el of Array.from(this.records.keys())) {
if (el.isConnected === false) continue;
try {
this.releaseStatePreview(el);
} catch {
}
}
this.records.clear();
this.originalChildOrders.clear();
this.undoStack = [];
this.redoStack = [];
this.userNotes = '';
this.clearLocalStorage();
this.emitChange();
}
clearSession(resetDom = false, preserveStorage = false) {
if (resetDom) {
for (const [el, rec] of this.records.entries()) {
this.restoreOriginalInlineStyles(el, rec);
if (typeof rec.textDiff?.originalHtml === 'string') {
el.innerHTML = rec.textDiff.originalHtml;
} else if (typeof rec.textDiff?.original === 'string') {
el.textContent = rec.textDiff.original;
}
if (rec.componentPropsDiff?.length) this.resetComponentProps(el, rec.componentPropsDiff);
}
for (const entry of (this.structureDraft?.active || []).slice().reverse()) entry.undo();
for (const [parent, nodes] of this.originalChildOrders) this.applyChildOrder(parent, nodes);
}
this.records.clear();
this.originalChildOrders.clear();
this.structureDraft?.clear();
this.undoStack = [];
this.redoStack = [];
this.userNotes = '';
if (!preserveStorage) this.clearLocalStorage();
this.emitChange();
}
}
class SessionStore extends SessionStorePersistence {
pageInstanceCounter = null;
recordStructureEdit(edit) {
const change = this.structureDraft.create(edit, (el) => this.getStorageSelector(el, undefined, true),
(source, copy) => this.prepareDuplicateBaseline(source, copy));
if (!change) return null;
this.batchLayoutEdit(() => {
this.ensureRecord(change.anchor);
change.redo();
this.structureDraft.active.push(change);
this.undoStack.push({ type: 'structure', element: change.selection, structure: change });
if (!this.isPerformingRedo) this.redoStack = [];
this.copyDraftToDuplicate(change.copies);
});
return change.selection.isConnected ? change.selection : change.parents.find((parent) => parent.isConnected) || null;
}
copyDraftToDuplicate(pairs) {
for (const { source, copy } of pairs || []) {
const record = this.getRecordForElement(source);
if (!record) continue;
const text = record.textDiff;
if (text?.changed) {
const keepHtml = Boolean(copy.childElementCount || text.originalHtml && text.original === text.current);
this.recordTextChange(copy, text.original, text.current, {
...text, originalHtml: keepHtml ? text.originalHtml : undefined, currentHtml: keepHtml ? copy.innerHTML : undefined,
});
}
for (const [key, diff] of Object.entries(record.styleDiff)) {
if (diff.isPreloaded) continue;
const property = key.includes(':') ? key.slice(key.indexOf(':') + 1) : key;
const guard = property === 'width' || property === 'height' ? record.geometryDiff?.[property]?.responsiveGuard : undefined;
this.recordStyleChange(copy, property, diff.after, {
stateTarget: diff.stateTarget || 'default',
tailwindIntent: diff.tailwindIntent,
exactValueRequested: diff.exactValueRequested,
tokenName: diff.tokenName,
responsiveGuard: guard,
}, record.computedContext?.activeBreakpointWidth);
}
for (const change of record.componentPropsDiff || []) {
if (this.restoreComponentChange(copy, change)) this.pushComponentUndo(copy, change, change.before);
}
}
}
isolateTabDraft() {
const previousKey = this.getStorageKey();
try {
const tabKey = 'ajeito:tab';
let tabId = sessionStorage.getItem(tabKey);
let cloned = false;
try {
cloned = Boolean(tabId && window.opener?.sessionStorage.getItem(tabKey) === tabId);
} catch {
}
if (!tabId || cloned) {
tabId = Date.now().toString(36) + '-' + Math.random().toString(36).slice(2);
sessionStorage.setItem(tabKey, tabId);
}
const key = `${previousKey}:${tabId}`;
const legacy = localStorage.getItem(previousKey);
if (legacy && !localStorage.getItem(key)) {
localStorage.setItem(key, legacy);
localStorage.removeItem(previousKey);
}
this.setStorageKey(key);
} catch {
}
}
setPageInstanceCounter(counter) {
this.pageInstanceCounter = counter;
}
buildPayload() {
const activeModifications = [];
const structures = this.structureDraft?.active || [];
for (const [el, rec] of this.records.entries()) {
const actions = structures.filter((entry) => entry.anchor === el).map((entry) => entry.data);
if (!actions.length && !SessionStore.hasModifications(rec)) continue;
if (el.isConnected === false) {
if (actions.length) activeModifications.push({
...rec, selectorPath: this.getStorageSelector(el, rec.selectorPath), styleDiff: {},
cascadeDiffs: undefined, textDiff: undefined, geometryDiff: undefined, layoutAction: undefined,
componentPropsDiff: undefined, structureActions: actions,
});
continue;
}
rec.accessibilityCheck = this.computeContrastInDefaultState(el, rec);
if (this.pageInstanceCounter) {
try {
const info = this.pageInstanceCounter(el, rec);
if (info) rec.pageInstances = info;
} catch {
}
}
const structuralSelector = this.structureDraft?.selector(el);
activeModifications.push(actions.length || structuralSelector
? { ...rec, selectorPath: structuralSelector || rec.selectorPath, ...(actions.length ? { structureActions: actions } : {}) }
: rec);
}
return {
sessionId: this.sessionId,
timestamp: new Date().toISOString(),
url: window.location.href,
viewport: {
width: window.innerWidth,
height: window.innerHeight,
},
designFidelity: this.designFidelity,
userNotes: this.userNotes.trim() || undefined,
...(SessionStore.detectPageColorScheme().scheme === 'dark' ? { colorScheme: 'dark'} : {}),
modifications: activeModifications.map((rec) => SessionStore.slimRecordForPayload(rec)),
};
}
computeContrastInDefaultState(el, rec) {
const active = rec.behaviorContext?.activeStateTarget || 'default';
const previewing =
active !== 'default' &&
typeof el.getAttribute === 'function' &&
el.getAttribute('data-ajeito-state-target') === active;
if (!previewing) return this.computeContrast(el);
try {
this.applyStatePreview(el, 'default');
return this.computeContrast(el);
} finally {
this.applyStatePreview(el, active);
}
}
countContrastAlerts(payload) {
const byId = new Map();
for (const [el, rec] of this.records.entries()) byId.set(rec.id, el);
let n = 0;
for (const mod of payload.modifications) {
const el = byId.get(mod.id);
if (SessionStore.isContrastAlertRelevant(mod, SessionStore.hasDirectTextNode(el))) n++;
}
return n;
}
detachApplyDraft(payload) {
const sent = new Set(payload.modifications.map((mod) => mod.id));
const structureIds = new Set(payload.modifications.flatMap((mod) => (mod.structureActions || []).map((action) => action.id)));
this.structureDraft?.forget(structureIds);
const elements = new Set();
for (const [el, rec] of this.records) {
if (!sent.has(rec.id)) continue;
elements.add(el);
this.releaseStatePreview(el);
this.records.delete(el);
this.baseComputedCache.delete(el);
this.originalStyleAttrs.set(el, el.getAttribute('style') || '');
if (rec.layoutAction && el.parentElement) this.originalChildOrders.delete(el.parentElement);
}
const keep = (entry) => !elements.has(entry.element)
&& !structureIds.has(entry.structure?.data.id || entry.structureData?.id || '');
this.undoStack = this.undoStack.filter(keep);
this.redoStack = this.redoStack.filter(keep);
if (this.userNotes.trim() === (payload.userNotes || '')) this.userNotes = '';
this.persistToLocalStorage();
this.emitChange();
}
recoverApplyDraft(payload) {
let restored = 0;
let skipped = 0;
const actions = payload.modifications.flatMap((mod) => (mod.structureActions || []).map((action) => ({ action, mod })));
actions.sort((a, b) => a.action.sequence - b.action.sequence);
for (const { action, mod } of actions) {
if (this.structureDraft.active.some((entry) => entry.data.id === action.id)) { skipped++; continue; }
const entry = this.structureDraft.recover(action, (source, copy) => this.prepareDuplicateBaseline(source, copy));
if (!entry) { skipped++; continue; }
const anchor = this.ensureRecord(entry.anchor);
anchor.targetScope = mod.targetScope;
anchor.listContext.listScope = mod.listContext.listScope;
this.structureDraft.active.push(entry);
this.undoStack.push({ type: 'structure', element: entry.selection, structure: entry });
restored++;
}
const recoveredStructure = restored > 0;
for (const sent of payload.modifications) {
if (sent.structureActions?.length && !sent.geometryDiff && !sent.layoutAction && !sent.textDiff?.changed &&
!sent.componentPropsDiff?.length && !Object.keys(sent.styleDiff).length &&
!Object.values(sent.cascadeDiffs || {}).some((branch) => Object.values(branch || {}).some((diff) => !diff.isPreloaded))) continue;
let el;
try {
el = this.structureDraft?.resolve(sent.selectorPath) || document.querySelector(sent.selectorPath);
} catch {
el = null;
}
if (!el || !el.isConnected || el.tagName.toLowerCase() !== sent.tagName.toLowerCase()) {
skipped++;
continue;
}
const current = this.ensureRecord(el);
const hasNewer = SessionStore.hasModifications(current);
if (hasNewer && (
current.targetScope !== sent.targetScope || current.listContext.listScope !== sent.listContext.listScope
)) {
skipped++;
continue;
}
const branches = { ...sent.cascadeDiffs, default: sent.styleDiff };
for (const [state, diffs] of Object.entries(branches)) {
const target = state;
for (const [property, diff] of Object.entries(diffs || {})) {
if (diff.isPreloaded) continue;
const newer = target === 'default' ? current.styleDiff[property] : current.cascadeDiffs?.[target]?.[property];
if (newer && !newer.isPreloaded) {
skipped++;
continue;
}
this.recordStyleChange(el, property, diff.after, {
stateTarget: target,
tailwindIntent: diff.tailwindIntent,
exactValueRequested: diff.exactValueRequested,
tokenName: diff.tokenName,
...(diff.tokenName?.startsWith('--') ? { actionType: 'style-changed'} : {}),
});
const recovered = target === 'default' ? current.styleDiff[property] : current.cascadeDiffs?.[target]?.[property];
if (!recovered || recovered.isPreloaded) {
const branch = target === 'default' ? current.styleDiff : ((current.cascadeDiffs ??= {})[target] ??= {});
branch[property] = { ...diff };
this.applyStatePreview(el, current.behaviorContext.activeStateTarget);
}
restored++;
}
}
const edit = sent.textDiff;
if (edit?.changed) {
if (current.textDiff?.changed) skipped++;
else {
this.recordTextChange(el, edit.original, edit.current, edit);
if (edit.currentHtml !== undefined) {
el.innerHTML = edit.currentHtml;
this.structureDraft?.rebindCreatedTree(el);
} else el.textContent = edit.current;
restored++;
}
}
for (const change of sent.componentPropsDiff || []) {
if (current.componentPropsDiff?.some((diff) => diff.prop === change.prop) || !this.restoreComponentChange(el, change, true)) {
skipped++;
continue;
}
this.pushComponentUndo(el, change, change.before);
restored++;
}
const layout = sent.layoutAction;
if (layout && el.parentElement) {
const index = Array.from(el.parentElement.children).indexOf(el);
if (current.layoutAction || index !== layout.previousIndex) skipped++;
else {
this.recordReorderInParent(el, el.parentElement, index, layout.newIndex);
restored++;
}
}
if (!hasNewer) {
current.canvasActions = [...sent.canvasActions];
if (sent.geometryDiff) current.geometryDiff = structuredClone(sent.geometryDiff);
}
this.setElementTargetScope(el, sent.targetScope);
if (sent.listContext.listScope) this.setElementListScope(el, sent.listContext.listScope);
}
if (!this.userNotes && payload.userNotes) {
this.setUserNotes(payload.userNotes);
this.emitChange();
}
if (recoveredStructure) {
this.persistToLocalStorage();
this.emitChange();
}
return { restored, skipped };
}
static slimRecordForPayload(rec) {
const componentStack = rec.componentStack.map((frame) => {
const { memoizedProps: _alias, ...rest } = frame;
return rest;
});
return { ...rec, componentStack };
}
}
       
function isEditableTarget(el) {
if (!el || typeof el !== 'object') return false;
return el.isConnected !== false;
}
function captureEditTargets(primary, selection, epoch, stateTarget) {
const targets = [];
const source = selection && selection.length > 0 ? selection : primary ? [primary] : [];
for (const el of source) {
if (el && targets.indexOf(el) === -1) targets.push(el);
}
if (primary && targets.indexOf(primary) === -1) targets.unshift(primary);
return { primary: primary || null, targets, epoch, stateTarget: stateTarget || 'default' };
}
function selectionChanged(prevPrimary, prevSelection, nextPrimary, nextSelection) {
if (prevPrimary !== nextPrimary) return true;
for (const el of nextSelection) {
if (prevSelection.indexOf(el) === -1) return true;
}
for (const el of prevSelection) {
if (nextSelection.indexOf(el) === -1) return true;
}
return false;
}
function applyStyleToTargets(targets, prop, value, options, record) {
let written = 0;
for (const el of targets || []) {
if (!isEditableTarget(el)) continue;
record(el, prop, value, options);
written += 1;
}
return written;
}
function isValidHexColor(value) {
return typeof value === 'string' && /^#(?:[0-9a-fA-F]{3,4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/.test(value);
}
const AjeitoIcons = {
svg(inner, size = 14, strokeWidth = 1.75) {
return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${strokeWidth}" stroke-linecap="round" stroke-linejoin="round" class="ajeito-icon" style="vertical-align:middle;flex-shrink:0;">${inner}</svg>`;
},
sparkles(size = 14) {
return AjeitoIcons.svg(
'<path d="m12 3-1.9 5.8a2 2 0 0 1-1.3 1.3L3 12l5.8 1.9a2 2 0 0 1 1.3 1.3L12 21l1.9-5.8a2 2 0 0 1 1.3-1.3L21 12l-5.8-1.9a2 2 0 0 1-1.3-1.3Z"/><path d="M5 3v4"/><path d="M19 17v4"/><path d="M3 5h4"/><path d="M17 19h4"/>',
size
);
},
layers(size = 14) {
return AjeitoIcons.svg(
'<path d="m12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83Z"/><path d="m22 12.65-9.17 4.16a2 2 0 0 1-1.66 0L2 12.65"/><path d="m22 17.65-9.17 4.16a2 2 0 0 1-1.66 0L2 17.65"/>',
size
);
},
cursorClick(size = 14) {
return AjeitoIcons.svg(
'<path d="m3 3 7.07 16.97 2.51-7.39 7.39-2.51L3 3z"/><path d="m13 13 6 6"/>',
size
);
},
hand(size = 14) {
return AjeitoIcons.svg(
'<path d="M18 11V6a2 2 0 0 0-2-2v0a2 2 0 0 0-2 2v0"/><path d="M14 10V4a2 2 0 0 0-2-2v0a2 2 0 0 0-2 2v2"/><path d="M10 10.5V6a2 2 0 0 0-2-2v0a2 2 0 0 0-2 2v8"/><path d="M18 8a2 2 0 1 1 4 0v6a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.86-5.99-2.34l-3.6-3.6a2 2 0 0 1 2.83-2.82L7 15"/>',
size
);
},
magnet(size = 14) {
return AjeitoIcons.svg(
'<path d="m6 15-4-4 6.7-6.7a7.07 7.07 0 0 1 10 0l4.7 4.7-4 4"/><path d="m9 12 3 3"/><path d="m15 6 3 3"/>',
size
);
},
crosshair(size = 14) {
return AjeitoIcons.svg(
'<circle cx="12" cy="12" r="10"/><line x1="22" x2="18" y1="12" y2="12"/><line x1="6" x2="2" y1="12" y2="12"/><line x1="12" x2="12" y1="6" y2="2"/><line x1="12" x2="12" y1="22" y2="18"/>',
size
);
},
cornerLeftUp(size = 14) {
return AjeitoIcons.svg(
'<polyline points="14 9 9 4 4 9"/><path d="M20 20h-7a4 4 0 0 1-4-4V4"/>',
size
);
},
rotateCcw(size = 14) {
return AjeitoIcons.svg(
'<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/>',
size
);
},
rotateCw(size = 14) {
return AjeitoIcons.svg(
'<path d="M21 12a9 9 0 1 1-9-9c2.52 0 4.85.99 6.74 2.74L21 8"/><path d="M21 3v5h-5"/>',
size
);
},
trash2(size = 14) {
return AjeitoIcons.svg(
'<path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/><line x1="10" x2="10" y1="11" y2="17"/><line x1="14" x2="14" y1="11" y2="17"/>',
size
);
},
mapPin(size = 14) {
return AjeitoIcons.svg(
'<path d="M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0"/><circle cx="12" cy="10" r="3"/>',
size
);
},
component(size = 14) {
return AjeitoIcons.svg(
'<path d="M5.5 8.5 9 12l-3.5 3.5L2 12l3.5-3.5Z"/><path d="m12 2 3.5 3.5L12 9 8.5 5.5 12 2Z"/><path d="M18.5 8.5 22 12l-3.5 3.5L15 12l3.5-3.5Z"/><path d="m12 15 3.5 3.5L12 22l-3.5-3.5L12 15Z"/>',
size
);
},
bookOpen(size = 14) {
return AjeitoIcons.svg(
'<path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/>',
size
);
},
palette(size = 14) {
return AjeitoIcons.svg(
'<circle cx="13.5" cy="6.5" r=".5" fill="currentColor"/><circle cx="17.5" cy="10.5" r=".5" fill="currentColor"/><circle cx="8.5" cy="7.5" r=".5" fill="currentColor"/><circle cx="6.5" cy="12.5" r=".5" fill="currentColor"/><path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.926 0 1.648-.746 1.648-1.688 0-.437-.18-.835-.437-1.125-.29-.289-.438-.652-.438-1.125a1.64 1.64 0 0 1 1.668-1.668h1.996c3.051 0 5.555-2.503 5.555-5.554C21.965 6.012 17.461 2 12 2z"/>',
size
);
},
pipette(size = 14) {
return AjeitoIcons.svg(
'<path d="m14 7 3 3"/><path d="M7.7 13.3 2 19l3 3 5.7-5.7a6.02 6.02 0 0 0 8.5-8.5l-3-3a6 6 0 0 0-8.5 8.5z"/>',
size
);
},
arrowRight(size = 14) {
return AjeitoIcons.svg(
'<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>',
size
);
},
arrowUp(size = 14) {
return AjeitoIcons.svg(
'<path d="M12 19V5"/><path d="m5 12 7-7 7 7"/>',
size
);
},
arrowDown(size = 14) {
return AjeitoIcons.svg(
'<path d="M12 5v14"/><path d="m19 12-7 7-7-7"/>',
size
);
},
alignCenter(size = 14) {
return AjeitoIcons.svg(
'<line x1="21" x2="3" y1="6" y2="6"/><line x1="17" x2="7" y1="12" y2="12"/><line x1="19" x2="5" y1="18" y2="18"/>',
size
);
},
check(size = 14) {
return AjeitoIcons.svg('<polyline points="20 6 9 17 4 12"/>', size);
},
checkCircle2(size = 14) {
return AjeitoIcons.svg(
'<circle cx="12" cy="12" r="10"/><path d="m9 12 2 2 4-4"/>',
size
);
},
alertTriangle(size = 14) {
return AjeitoIcons.svg(
'<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><line x1="12" x2="12" y1="9" y2="13"/><line x1="12" x2="12.01" y1="17" y2="17"/>',
size
);
},
wand2(size = 14) {
return AjeitoIcons.svg(
'<path d="m21.64 3.64-1.28-1.28a1.21 1.21 0 0 0-1.72 0L2.36 18.64a1.21 1.21 0 0 0 0 1.72l1.28 1.28a1.2 1.2 0 0 0 1.72 0L21.64 5.36a1.2 1.2 0 0 0 0-1.72Z"/><path d="m14 7 3 3"/><path d="M5 6v4"/><path d="M19 14v4"/><path d="M10 2v2"/><path d="M7 8H3"/><path d="M21 16h-4"/><path d="M11 3H9"/>',
size
);
},
sliders(size = 14) {
return AjeitoIcons.svg(
'<line x1="4" x2="4" y1="21" y2="14"/><line x1="4" x2="4" y1="10" y2="3"/><line x1="12" x2="12" y1="21" y2="12"/><line x1="12" x2="12" y1="8" y2="3"/><line x1="20" x2="20" y1="21" y2="16"/><line x1="20" x2="20" y1="12" y2="3"/><line x1="1" x2="7" y1="14" y2="14"/><line x1="9" x2="15" y1="8" y2="8"/><line x1="17" x2="23" y1="16" y2="16"/>',
size
);
},
code(size = 14) {
return AjeitoIcons.svg(
'<polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/>',
size
);
},
plus(size = 14) {
return AjeitoIcons.svg(
'<line x1="12" x2="12" y1="5" y2="19"/><line x1="5" x2="19" y1="12" y2="12"/>',
size
);
},
info(size = 14) {
return AjeitoIcons.svg(
'<circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/>',
size
);
},
alertCircle(size = 14) {
return AjeitoIcons.svg(
'<circle cx="12" cy="12" r="10"/><line x1="12" x2="12" y1="8" y2="12"/><line x1="12" x2="12.01" y1="16" y2="16"/>',
size
);
},
x(size = 14) {
return AjeitoIcons.svg(
'<line x1="18" x2="6" y1="6" y2="18"/><line x1="6" x2="18" y1="6" y2="18"/>',
size
);
},
chevronRight(size = 12) {
return AjeitoIcons.svg('<polyline points="9 18 15 12 9 6"/>', size);
},
chevronDown(size = 12) {
return AjeitoIcons.svg('<polyline points="6 9 12 15 18 9"/>', size);
},
type(size = 14) {
return AjeitoIcons.svg(
'<polyline points="4 7 4 4 20 4 20 7"/><line x1="9" x2="15" y1="20" y2="20"/><line x1="12" x2="12" y1="4" y2="20"/>',
size
);
},
copy(size = 14) {
return AjeitoIcons.svg(
'<rect width="14" height="14" x="8" y="8" rx="2" ry="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/>',
size
);
},
activity(size = 14) {
return AjeitoIcons.svg(
'<path d="M22 12h-4l-3 9L9 3l-3 9H2"/>',
size
);
},
zap(size = 14) {
return AjeitoIcons.svg(
'<polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>',
size
);
},
mousePointer(size = 14) {
return AjeitoIcons.svg(
'<path d="m3 3 7.07 16.97 2.51-7.39 7.39-2.51L3 3z"/>',
size
);
},
focus(size = 14) {
return AjeitoIcons.svg(
'<circle cx="12" cy="12" r="3"/><path d="M3 7V5a2 2 0 0 1 2-2h2"/><path d="M17 3h2a2 2 0 0 1 2 2v2"/><path d="M21 17v2a2 2 0 0 1-2 2h-2"/><path d="M7 21H5a2 2 0 0 1-2-2v-2"/>',
size
);
},
lock(size = 14) {
return AjeitoIcons.svg(
'<rect width="18" height="11" x="3" y="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
size
);
},
unlock(size = 14) {
return AjeitoIcons.svg(
'<rect width="18" height="11" x="3" y="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 9.9-1"/>',
size
);
},
grid(size = 14) {
return AjeitoIcons.svg(
'<rect width="18" height="18" x="3" y="3" rx="2"/><path d="M3 9h18"/><path d="M3 15h18"/><path d="M9 3v18"/><path d="M15 3v18"/>',
size
);
},
image(size = 14) {
return AjeitoIcons.svg(
'<rect width="18" height="18" x="3" y="3" rx="2" ry="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"/>',
size
);
},
eye(size = 14) {
return AjeitoIcons.svg(
'<path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/>',
size
);
},
eyeOff(size = 14) {
return AjeitoIcons.svg(
'<path d="M9.88 9.88a3 3 0 1 0 4.24 4.24"/><path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c7 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68"/><path d="M6.61 6.61A13.526 13.526 0 0 0 2 12s3 7 10 7a9.74 9.74 0 0 0 5.39-1.61"/><line x1="2" x2="22" y1="2" y2="22"/>',
size
);
},
box(size = 14) {
return AjeitoIcons.svg(
'<path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/><path d="m3.3 7 8.7 5 8.7-5"/><path d="M12 22V12"/>',
size
);
},
refreshCw(size = 14) {
return AjeitoIcons.svg(
'<path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/><path d="M8 16H3v5"/>',
size
);
},
search(size = 14) {
return AjeitoIcons.svg('<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>', size);
},
messageSquare(size = 14) {
return AjeitoIcons.svg(
'<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>',
size
);
},
loader(size = 14) {
return AjeitoIcons.svg('<path d="M21 12a9 9 0 1 1-6.219-8.56"/>', size);
},
bot(size = 14) {
return AjeitoIcons.svg(
'<path d="M12 8V4H8"/><rect width="16" height="12" x="4" y="8" rx="2"/><path d="M2 14h2"/><path d="M20 14h2"/><path d="M15 13v2"/><path d="M9 13v2"/>',
size
);
},
anchor(size = 14) {
return AjeitoIcons.svg(
'<path d="M12 22V8"/><path d="M5 12H2a10 10 0 0 0 20 0h-3"/><circle cx="12" cy="5" r="3"/>',
size
);
},
bold(size = 14) {
return AjeitoIcons.svg(
'<path d="M6 12h9a4 4 0 0 1 0 8H7a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1h7a4 4 0 0 1 0 8"/>',
size
);
},
italic(size = 14) {
return AjeitoIcons.svg(
'<line x1="19" x2="10" y1="4" y2="4"/><line x1="14" x2="5" y1="20" y2="20"/><line x1="15" x2="9" y1="4" y2="20"/>',
size
);
},
underline(size = 14) {
return AjeitoIcons.svg('<path d="M6 4v6a6 6 0 0 0 12 0V4"/><line x1="4" x2="20" y1="20" y2="20"/>', size);
},
gap(size = 14) {
return AjeitoIcons.svg(
'<rect width="6" height="16" x="3" y="4" rx="1"/><rect width="6" height="16" x="15" y="4" rx="1"/><path d="M12 9v6"/>',
size
);
},
padding(size = 14) {
return AjeitoIcons.svg(
'<rect width="18" height="18" x="3" y="3" rx="2"/><rect width="8" height="8" x="8" y="8" rx="1"/>',
size
);
},
aLargeSmall(size = 14) {
return AjeitoIcons.svg(
'<path d="M21 14h-5"/><path d="M16 16v-3.5a2.5 2.5 0 0 1 5 0V16"/><path d="M4.5 13h6"/><path d="m3 16 4.5-9 4.5 9"/>',
size
);
},
square(size = 14) {
return AjeitoIcons.svg('<rect width="18" height="18" x="3" y="3" rx="2"/>', size);
},
radius(size = 14) {
return AjeitoIcons.svg('<path d="M4 20v-8a8 8 0 0 1 8-8h8"/>', size);
},
droplet(size = 14) {
return AjeitoIcons.svg(
'<path d="M12 22a7 7 0 0 0 7-7c0-2-1-3.9-3-5.5s-3.5-4-4-6.5c-.5 2.5-2 4.9-4 6.5C6 11.1 5 13 5 15a7 7 0 0 0 7 7z"/>',
size
);
},
};
function escapeHtml(str) {
return String(str ?? '')
.replace(/&/g, '&amp;')
.replace(/</g, '&lt;')
.replace(/>/g, '&gt;')
.replace(/"/g, '&quot;')
.replace(/'/g, '&#39;');
}
const ROLE_LABELS = {
atom: 'Átomo',
molecule: 'Molécula',
organism: 'Organismo',
page: 'Página',
};
const SCOPE_LABELS = {
'instance-only': 'Esta tela',
'component-definition': 'Componente',
'design-system-and-docs': 'Design system',
};
function isSingleListItem(rec) {
const ctx = rec?.listContext;
return !!ctx && ctx.isLikelyListItem === true && ctx.listScope === 'single-item';
}
function resolveEffectiveScope(rec) {
if (rec.targetScope === 'component-definition') return { kind: 'component', label: 'Componente em todo o produto' };
if (rec.targetScope === 'design-system-and-docs') return { kind: 'design-system', label: 'Tokens, componente, tela e documentação' };
if (isSingleListItem(rec)) return { kind: 'single', label: 'Só este item' };
const list = rec.listContext;
if (list?.isLikelyListItem && list.siblingCount > 1) return { kind: 'list', label: `${list.siblingCount} itens da lista` };
const count = rec.pageInstances?.count;
if (count && count > 1) return { kind: 'page', label: `${count} instâncias iguais nesta tela` };
return { kind: 'single', label: 'Só este item' };
}
const FONT_WEIGHT_LABELS = {
'100': 'Fino',
'200': 'Extraleve',
'300': 'Leve',
'400': 'Regular',
'500': 'Médio',
'600': 'Semibold',
'700': 'Negrito',
'800': 'Extranegrito',
'900': 'Black',
};
const CURSOR_LABELS = {
default: 'Padrão',
auto: 'Automático',
pointer: 'Mão',
'not-allowed': 'Bloqueado',
text: 'Texto',
};
const TRANSITION_PROP_LABELS = {
none: 'Nenhuma',
colors: 'Cores',
all: 'Tudo',
opacity: 'Opacidade',
transform: 'Transformação',
};
const TRANSITION_EASE_LABELS = {
linear: 'Linear',
'ease-in': 'Entrada',
'ease-out': 'Saída',
'ease-in-out': 'Entrada e saída',
ease: 'Suave',
};
const SCRUBBER_HINT = 'Arraste para ajustar · Shift ×10 · Alt precisão';
function normalizeTransitionProp(value) {
const v = String(value || '').trim().toLowerCase();
if (!v || v === 'none') return 'none';
if (v === 'all') return 'all';
if (v === 'opacity') return 'opacity';
if (v === 'transform') return 'transform';
if (v.includes('background-color') && v.includes('color')) return 'colors';
if (v === 'colors') return 'colors';
return v;
}
function durationToMs(value) {
const v = String(value || '').split(',')[0].trim().toLowerCase();
const num = parseFloat(v);
if (Number.isNaN(num)) return null;
return Math.round(v.endsWith('ms') ? num : num * 1000);
}
function formatContrastBadgeText(contrast) {
const level =
contrast.wcagLevel === 'FAIL' ? 'Falha' : contrast.wcagLevel === 'AA-Large' ? 'AA' : contrast.wcagLevel;
const ratio = Number(contrast.contrastRatio);
return `${level} ${Number.isFinite(ratio) ? (Math.floor(ratio * 10) / 10).toFixed(1) : '—'}`;
}
function summarizeImpactNote(note) {
const text = String(note || '');
if (/:hover/.test(text)) return 'Tem estilo :hover — revise o contraste.';
if (/foco|focus/i.test(text)) return 'Tem anel de foco — mantenha-o visível.';
if (/disabled|desabilitad/i.test(text)) return 'Tem estado desativado — mantenha a opacidade.';
if (/transi/i.test(text)) return 'Tem transição — a mudança será animada.';
if (/aberto|expandido/i.test(text)) return 'Tem estado aberto — revise as duas variantes.';
const first = text.split(/[.(]/)[0].trim();
if (!first) return 'Revise o impacto nos estados.';
return first.length > 60 ? `${first.slice(0, 57)}…` : `${first}.`;
}
function renderMenuItem(attrs, label, isCurrent, hint = '') {
return `<button type="button" class="ajeito-menu-item${isCurrent ? ' ajeito-menu-item--current' : ''}" role="menuitemradio" aria-checked="${isCurrent ? 'true' : 'false'}" tabindex="-1" ${attrs}><span class="ajeito-menu-item-check" aria-hidden="true">${AjeitoIcons.check(12)}</span><span class="ajeito-menu-item-label">${label}</span>${hint ? `<span class="ajeito-menu-item-hint">${hint}</span>` : ''}</button>`;
}
function getScrubberMinValue(cssProp) {
return cssProp === 'fontSize' ? 1 : 0;
}
function detectCssModuleClass(rawClasses, componentName, tagName) {
if (rawClasses) {
const list = rawClasses.trim().split(/\s+/);
for (const cls of list) {
const m1 = cls.match(/^[A-Za-z0-9-]+_([a-zA-Z][a-zA-Z0-9_-]*)__[a-zA-Z0-9_-]+$/);
if (m1) return { className: m1[1], isExistingModule: true };
const m2 = cls.match(/^_([a-zA-Z][a-zA-Z0-9_-]*)_[a-zA-Z0-9]{4,}(?:_\d+)?$/);
if (m2) return { className: m2[1], isExistingModule: true };
const m3 = cls.match(/^([a-zA-Z][a-zA-Z0-9-]*)_[a-f0-9]{4,}$/i);
if (m3 && !/^(bg|text|border|p|m|gap|rounded|w|h|flex|grid)_/.test(cls)) {
return { className: m3[1], isExistingModule: true };
}
}
}
if (componentName && componentName !== 'Unknown' && !/^(div|span|button|section|article)$/i.test(componentName)) {
const c = componentName.charAt(0).toLowerCase() + componentName.slice(1);
return { className: c, isExistingModule: false };
}
if (tagName) {
const t = tagName.toLowerCase();
const tagMap = {
button: 'button',
a: 'link',
h1: 'title',
h2: 'heading',
h3: 'subheading',
input: 'input',
textarea: 'textarea',
ul: 'list',
li: 'item',
nav: 'nav',
header: 'header',
footer: 'footer',
div: 'container',
span: 'label',
img: 'image',
section: 'section',
article: 'article',
p: 'text',
form: 'form',
table: 'table',
};
return { className: tagMap[t] || t, isExistingModule: false };
}
return { className: 'root', isExistingModule: false };
}
function getCssModuleFileName(fileName, componentName) {
if (fileName) {
const base = fileName.split(/[\\/]/).pop() || '';
if (base) {
return base.replace(/\.(tsx?|jsx?|vue|svelte|html)$/, '.module.css');
}
}
const name = componentName && componentName !== 'Unknown' ? componentName : 'Component';
return `${name}.module.css`;
}
function resolveCssModuleFileName(rawClasses, fileName, componentName, doc) {
const tokens = (rawClasses || '').trim().split(/\s+/).filter(Boolean);
const targetDoc = doc ?? (typeof document !== 'undefined' ? document : null);
if (targetDoc && tokens.length > 0) {
try {
const sheets = targetDoc.querySelectorAll('style[data-vite-dev-id]');
for (const sheet of Array.from(sheets)) {
const devId = sheet.getAttribute('data-vite-dev-id') || '';
if (!/\.module\.(css|scss|sass|less)(\?|$)/.test(devId)) continue;
const css = sheet.textContent || '';
if (tokens.some((t) => css.includes(`.${t}`))) {
const base = devId.split('?')[0].split(/[\\/]/).pop();
if (base) return base;
}
}
} catch {
}
}
for (const token of tokens) {
const m = token.match(/^([A-Za-z0-9-]+)_[a-zA-Z][a-zA-Z0-9_-]*__[a-zA-Z0-9_-]+$/);
if (m) return `${m[1]}.module.css`;
}
return getCssModuleFileName(fileName, componentName);
}
const CSS_PROP_MAP = {
backgroundColor: 'background-color',
borderRadius: 'border-radius',
borderTopLeftRadius: 'border-top-left-radius',
borderTopRightRadius: 'border-top-right-radius',
borderBottomLeftRadius: 'border-bottom-left-radius',
borderBottomRightRadius: 'border-bottom-right-radius',
borderWidth: 'border-width',
borderColor: 'border-color',
borderStyle: 'border-style',
fontFamily: 'font-family',
fontSize: 'font-size',
fontWeight: 'font-weight',
lineHeight: 'line-height',
letterSpacing: 'letter-spacing',
textAlign: 'text-align',
paddingTop: 'padding-top',
paddingRight: 'padding-right',
paddingBottom: 'padding-bottom',
paddingLeft: 'padding-left',
marginTop: 'margin-top',
marginRight: 'margin-right',
marginBottom: 'margin-bottom',
marginLeft: 'margin-left',
flexDirection: 'flex-direction',
alignItems: 'align-items',
justifyContent: 'justify-content',
boxShadow: 'box-shadow',
transitionProperty: 'transition-property',
transitionDuration: 'transition-duration',
transitionTimingFunction: 'transition-timing-function',
};
function tidyCssValue(value) {
return value.replace(/(\d+\.\d{3,})(px|rem|em|%)?/g, (_m, num, unit) => {
return `${parseFloat(parseFloat(num).toFixed(2))}${unit || ''}`;
});
}
function toKebabCase(prop) {
if (CSS_PROP_MAP[prop]) return CSS_PROP_MAP[prop];
return prop.replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`);
}
function generateCssModuleRule(record, className) {
const diffLines = [];
const cleanLines = [];
let hasStyles = false;
const baseDiffs = record.cascadeDiffs?.default || {};
const baseEntries = Object.entries(baseDiffs).filter(([_, d]) => !d.isPreloaded);
const nudge = record.geometryDiff?.nudgeOffset;
const baseProps = new Set(baseEntries.map(([prop]) => prop));
const geomW = baseProps.has('width') ? undefined : record.geometryDiff?.width;
const geomH = baseProps.has('height') || baseProps.has('minHeight') ? undefined : record.geometryDiff?.height;
const hasBaseContent = baseEntries.length > 0 || Boolean(nudge) || Boolean(geomW) || Boolean(geomH);
diffLines.push(`.${className} {`);
cleanLines.push(`.${className} {`);
if (hasBaseContent) {
hasStyles = true;
for (const [prop, diff] of baseEntries) {
const kebab = toKebabCase(prop);
if (diff.before && diff.before !== diff.after) {
diffLines.push(`-  ${kebab}: ${tidyCssValue(diff.before)};`);
}
diffLines.push(`+  ${kebab}: ${tidyCssValue(diff.after)};`);
cleanLines.push(`  ${kebab}: ${tidyCssValue(diff.after)};`);
}
if (nudge && (nudge.deltaX !== 0 || nudge.deltaY !== 0)) {
diffLines.push(`+  transform: translate(${nudge.deltaX}px, ${nudge.deltaY}px);`);
cleanLines.push(`  transform: translate(${nudge.deltaX}px, ${nudge.deltaY}px);`);
}
if (geomW) {
diffLines.push(`+  width: ${tidyCssValue(geomW.after)};`);
cleanLines.push(`  width: ${tidyCssValue(geomW.after)};`);
}
if (geomH) {
diffLines.push(`+  height: ${tidyCssValue(geomH.after)};`);
cleanLines.push(`  height: ${tidyCssValue(geomH.after)};`);
}
} else {
diffLines.push(`   /* Nenhuma propriedade base alterada */`);
cleanLines.push(`   /* Nenhuma propriedade base alterada */`);
}
diffLines.push(`}`);
cleanLines.push(`}`);
const stateSelectors = {
hover: `.${className}:hover`,
focus: `.${className}:focus`,
active: `.${className}:active`,
open: `.${className}[data-state="open"]`,
disabled: `.${className}:disabled`,
};
if (record.cascadeDiffs) {
for (const [state, sel] of Object.entries(stateSelectors)) {
const branch = record.cascadeDiffs[state];
if (!branch) continue;
const validEntries = Object.entries(branch).filter(([_, d]) => !d.isPreloaded);
if (validEntries.length > 0) {
hasStyles = true;
diffLines.push('');
cleanLines.push('');
diffLines.push(`${sel} {`);
cleanLines.push(`${sel} {`);
for (const [prop, diff] of validEntries) {
const kebab = toKebabCase(prop);
if (diff.before && diff.before !== diff.after) {
diffLines.push(`-  ${kebab}: ${tidyCssValue(diff.before)};`);
}
diffLines.push(`+  ${kebab}: ${tidyCssValue(diff.after)};`);
cleanLines.push(`  ${kebab}: ${tidyCssValue(diff.after)};`);
}
diffLines.push(`}`);
cleanLines.push(`}`);
}
}
}
return {
rules: diffLines.join('\n'),
diffLines,
cleanCss: cleanLines.join('\n'),
hasStyles,
};
}
function mergeTailwindClasses(originalClasses, newClasses) {
if (!originalClasses || !originalClasses.trim()) {
return (newClasses || []).join(' ');
}
if (!newClasses || newClasses.length === 0) {
return originalClasses.trim();
}
const origTokens = originalClasses.trim().split(/\s+/);
const getUtilityPrefix = (cls) => {
const parts = cls.split(':');
const base = parts.pop() || '';
const modifier = parts.join(':');
let category = '';
if (base.startsWith('bg-')) category = 'bg';
else if (base.startsWith('text-')) category = base.match(/^text-(xs|sm|base|lg|xl|\d+xl|\[\d+px\])$/) ? 'text-size' : 'text-color';
else if (base.startsWith('p-') || base.startsWith('px-') || base.startsWith('py-') || base.startsWith('pt-') || base.startsWith('pb-') || base.startsWith('pl-') || base.startsWith('pr-')) {
category = base.split('-')[0];
} else if (base.startsWith('m-') || base.startsWith('mx-') || base.startsWith('my-') || base.startsWith('mt-') || base.startsWith('mb-') || base.startsWith('ml-') || base.startsWith('mr-')) {
category = base.split('-')[0];
} else if (base.startsWith('rounded')) {
category = base.startsWith('rounded-t-') || base.startsWith('rounded-b-') || base.startsWith('rounded-l-') || base.startsWith('rounded-r-') ? base.slice(0, 9) : 'rounded';
} else if (base.startsWith('border-') || base === 'border') {
if (base === 'border' || base.match(/^border-(0|2|4|8|\[\d+px\])$/)) category = 'border-width';
else if (['border-solid', 'border-dashed', 'border-dotted', 'border-none'].includes(base)) category = 'border-style';
else category = 'border-color';
} else if (base.startsWith('font-')) category = 'font';
else if (base.startsWith('gap-')) category = 'gap';
else if (base.startsWith('w-')) category = 'w';
else if (base.startsWith('h-')) category = 'h';
else if (base.startsWith('opacity-')) category = 'opacity';
else if (base.startsWith('translate-x-')) category = 'translate-x';
else if (base.startsWith('translate-y-')) category = 'translate-y';
else category = base;
return modifier ? `${modifier}:${category}` : category;
};
const finalClasses = [];
const handledNew = new Set();
for (const token of origTokens) {
const tokenCat = getUtilityPrefix(token);
const repIdx = newClasses.findIndex((nc) => getUtilityPrefix(nc) === tokenCat);
if (repIdx !== -1) {
const rep = newClasses[repIdx];
if (!handledNew.has(rep)) {
finalClasses.push(rep);
handledNew.add(rep);
}
} else {
finalClasses.push(token);
}
}
for (const nc of newClasses) {
if (!handledNew.has(nc)) {
finalClasses.push(nc);
handledNew.add(nc);
}
}
return finalClasses.join(' ');
}
function generateJsxDiffSnippet(record, primaryFrame, format, el) {
const isCustom =
primaryFrame.componentName &&
primaryFrame.componentName !== 'Unknown' &&
primaryFrame.componentName !== record.tagName.toUpperCase() &&
/^[A-Z]/.test(primaryFrame.componentName);
const jsxTag = isCustom ? primaryFrame.componentName : record.tagName;
const isSelfClosing = /^(input|img|br|hr|meta|link)$/i.test(record.tagName);
const origClasses = (record.originalClasses || '').trim();
const compiledTailwind = [];
if (record.cascadeDiffs) {
for (const branch of Object.values(record.cascadeDiffs)) {
if (!branch) continue;
for (const diff of Object.values(branch)) {
if (diff?.tailwindIntent && !diff.isPreloaded) {
compiledTailwind.push(diff.tailwindIntent);
}
}
}
}
if (record.geometryDiff?.nudgeOffset?.suggestedCss) {
const nudgeCls = record.geometryDiff.nudgeOffset.suggestedCss;
if (!compiledTailwind.includes(nudgeCls)) {
compiledTailwind.push(nudgeCls);
}
}
const cssMod = detectCssModuleClass(record.originalClasses, primaryFrame.componentName, record.tagName);
const cssRule = generateCssModuleRule(record, cssMod.className);
let beforeTag = '';
let afterTag = '';
let tagChanged = false;
if (format === 'tailwind') {
const afterClasses = mergeTailwindClasses(origClasses, compiledTailwind);
beforeTag = origClasses ? `<${jsxTag} className="${origClasses}">` : `<${jsxTag}>`;
afterTag = afterClasses ? `<${jsxTag} className="${afterClasses}">` : `<${jsxTag}>`;
tagChanged = compiledTailwind.length > 0 && beforeTag !== afterTag;
} else {
beforeTag = cssMod.isExistingModule
? `<${jsxTag} className={styles.${cssMod.className}}>`
: (origClasses ? `<${jsxTag} className="${origClasses}">` : `<${jsxTag}>`);
afterTag = `<${jsxTag} className={styles.${cssMod.className}}>`;
tagChanged = beforeTag !== afterTag;
}
const textChanged = Boolean(
record.textDiff &&
record.textDiff.original !== record.textDiff.current &&
record.textDiff.original.trim() !== record.textDiff.current.trim()
);
const layoutAction = record.layoutAction;
const hasChanges =
(format === 'tailwind' ? tagChanged : (tagChanged || cssRule.hasStyles)) ||
textChanged ||
Boolean(layoutAction);
const diffLines = [];
if (!hasChanges) {
diffLines.push(`// Nenhum diff ainda. Ajuste estilos, dimensões ou texto no canvas.`);
if (isSelfClosing) {
diffLines.push(`  ${afterTag.replace(/>$/, ' />')}`);
} else {
diffLines.push(`  ${afterTag}`);
const text = el.children.length > 0 ? '{children}' : (el.textContent?.trim() || '{children}');
diffLines.push(`    ${text}`);
diffLines.push(`  </${jsxTag}>`);
}
} else {
if (format === 'css-modules' && !tagChanged && !textChanged && !layoutAction && cssRule.hasStyles) {
diffLines.push(`// className inalterado — mudanças em ${resolveCssModuleFileName(record.originalClasses, primaryFrame.fileName, primaryFrame.componentName)}`);
}
if (isSelfClosing) {
if (tagChanged) {
diffLines.push(`- ${beforeTag.replace(/>$/, ' />')}`);
diffLines.push(`+ ${afterTag.replace(/>$/, ' />')}`);
} else {
diffLines.push(`  ${afterTag.replace(/>$/, ' />')}`);
}
} else {
if (tagChanged) {
diffLines.push(`- ${beforeTag}`);
diffLines.push(`+ ${afterTag}`);
} else {
diffLines.push(`  ${afterTag}`);
}
if (layoutAction) {
if (layoutAction.isMapList) {
diffLines.push(`-   {/* Item anterior: #${layoutAction.previousIndex + 1} */}`);
diffLines.push(`+   {/* Item reordenado: #${layoutAction.newIndex + 1} no array .map()${layoutAction.itemKey ? ` (key: "${layoutAction.itemKey}")` : ''} */}`);
} else {
diffLines.push(`-   {/* Posição anterior: nó #${layoutAction.previousIndex + 1} */}`);
diffLines.push(`+   {/* Nova posição: nó #${layoutAction.newIndex + 1} */}`);
}
}
if (textChanged) {
diffLines.push(`-   ${record.textDiff.original}`);
diffLines.push(`+   ${record.textDiff.current}`);
} else {
const text = el.children.length > 0 ? '{children}' : (el.textContent?.trim() || '{children}');
diffLines.push(`    ${text}`);
}
diffLines.push(`  </${jsxTag}>`);
}
}
const rawDiff = diffLines.join('\n');
const formattedHtml = diffLines
.map((line) => {
if (line.startsWith('- ')) {
return `<div class="ajeito-diff-line ajeito-diff-line--del">${escapeHtml(line)}</div>`;
}
if (line.startsWith('+ ')) {
return `<div class="ajeito-diff-line ajeito-diff-line--add">${escapeHtml(line)}</div>`;
}
if (line.startsWith('//') || line.startsWith('/*')) {
return `<div class="ajeito-diff-line ajeito-diff-line--hint">${escapeHtml(line)}</div>`;
}
return `<div class="ajeito-diff-line ajeito-diff-line--ctx">${escapeHtml(line)}</div>`;
})
.join('');
return { rawDiff, formattedHtml, hasChanges };
}
function createFieldMenu() {
if (typeof document === 'undefined' || typeof document.createElement !== 'function') return;
const menu = document.createElement('div');
menu.className = 'ajeito-menu ajeito-hud-menu';
menu.setAttribute('role', 'menu');
menu.hidden = true;
this.uiLayer.appendChild(menu);
this.menuEl = menu;
this.hudEl.addEventListener('scroll', () => this.positionFieldMenu(), true);
menu.addEventListener('click', (e) => {
const item = (e.target)?.closest('.ajeito-menu-item');
if (!item) return;
e.preventDefault();
const trigger = this.openMenu?.trigger || null;
const editCtx = this.openMenu?.editCtx || null;
this.closeFieldMenu();
if (!editCtx) return;
this.applyPresetFromItem(item, editCtx);
const key = trigger?.dataset.fieldMenu;
if (key) {
(this.hudEl.querySelector(`[data-field-menu="${key}"]`))?.focus?.();
}
});
menu.addEventListener('keydown', (e) => {
const items = Array.from(menu.querySelectorAll('.ajeito-menu-item'));
if (items.length === 0) return;
const root = menu.getRootNode();
const active = (root && root.activeElement);
const idx = active ? items.indexOf(active) : -1;
const focusAt = (i) => {
const next = items[(i + items.length) % items.length];
items.forEach((it) => it.classList.remove('ajeito-menu-item--focused'));
next.classList.add('ajeito-menu-item--focused');
next.focus({ preventScroll: true });
};
if (e.key === 'ArrowDown') {
e.preventDefault();
focusAt(idx + 1);
} else if (e.key === 'ArrowUp') {
e.preventDefault();
focusAt(idx <= 0 ? items.length - 1 : idx - 1);
} else if (e.key === 'Home') {
e.preventDefault();
focusAt(0);
} else if (e.key === 'End') {
e.preventDefault();
focusAt(items.length - 1);
} else if (e.key === 'Escape') {
e.preventDefault();
e.stopPropagation();
const trigger = this.openMenu?.trigger;
this.closeFieldMenu();
trigger?.focus?.();
} else if (e.key === 'Tab') {
this.closeFieldMenu();
}
});
}
function toggleFieldMenu(key, trigger, editCtx) {
if (this.openMenu && this.openMenu.key === key) {
this.closeFieldMenu();
return;
}
this.openFieldMenu(key, trigger, true, editCtx);
}
function openFieldMenu(key, trigger, focusItem = true, editCtx = this.renderEditCtx) {
const menu = this.menuEl;
const html = this.fieldMenus.get(key);
if (!menu || !html) return;
if (this.openMenu && this.openMenu.trigger !== trigger) {
this.openMenu.trigger.setAttribute('aria-expanded', 'false');
}
let suppressedShield = this.openMenu?.suppressedShield || false;
if (!suppressedShield && !this.activeInlineEdit) {
this.shield.setInlineEditingText(true);
suppressedShield = true;
}
if (menu.innerHTML !== html) menu.innerHTML = html;
menu.hidden = false;
trigger.setAttribute('aria-expanded', 'true');
this.openMenu = { key, trigger, suppressedShield, editCtx };
this.positionFieldMenu();
if (typeof window !== 'undefined') {
window.addEventListener('pointerdown', this.boundMenuOutsidePointer, true);
window.addEventListener('resize', this.boundMenuViewportChange);
}
if (focusItem) {
const target =
(menu.querySelector('.ajeito-menu-item--current')) ||
(menu.querySelector('.ajeito-menu-item'));
if (target) {
target.classList.add('ajeito-menu-item--focused');
target.focus?.({ preventScroll: true });
}
}
}
function positionFieldMenu() {
const menu = this.menuEl;
if (!menu || !this.openMenu || menu.hidden) return;
const trigger = this.openMenu.trigger;
const anchor = (trigger.closest('.ajeito-field')) || trigger;
if (typeof anchor.getBoundingClientRect !== 'function') return;
const rect = anchor.getBoundingClientRect();
const vw = typeof window !== 'undefined' ? window.innerWidth : 1024;
const vh = typeof window !== 'undefined' ? window.innerHeight : 768;
menu.style.minWidth = `${Math.round(Math.max(120, rect.width))}px`;
const menuW = menu.offsetWidth || Math.max(120, rect.width);
const menuH = menu.offsetHeight || 160;
let left = rect.left;
left = Math.max(8, Math.min(vw - menuW - 8, left));
let top = rect.bottom + 4;
if (top + menuH > vh - 8) {
top = Math.max(8, rect.top - menuH - 4);
}
menu.style.left = `${Math.round(left)}px`;
menu.style.top = `${Math.round(top)}px`;
}
function handleMenuOutsidePointer(e) {
if (!this.openMenu || !this.menuEl) return;
const path = typeof e.composedPath === 'function' ? e.composedPath() : [];
if (path.includes(this.menuEl)) return;
if (path.includes(this.openMenu.trigger)) return;
this.closeFieldMenu();
}
function closeFieldMenu() {
const state = this.openMenu;
this.openMenu = null;
if (typeof window !== 'undefined') {
window.removeEventListener('pointerdown', this.boundMenuOutsidePointer, true);
window.removeEventListener('resize', this.boundMenuViewportChange);
}
if (this.menuEl) {
this.menuEl.hidden = true;
this.menuEl.innerHTML = '';
}
if (state) {
state.trigger.setAttribute('aria-expanded', 'false');
if (state.suppressedShield && !this.activeInlineEdit) {
this.shield.setInlineEditingText(false);
}
}
}
function applyPresetFromItem(item, ctx) {
const data = item.dataset;
if (data.fontFamilyReset !== undefined) {
this.resetEditToOriginal(ctx, 'fontFamily');
} else if (data.prop) {
const prop = data.prop;
const val = data.val || '';
this.applyEdit(ctx, prop, val, {
exactValueRequested: false,
...(data.twIntent ? { tailwindIntent: data.twIntent } : {}),
});
if (prop === 'borderWidth' && val !== '0px') {
this.applyEdit(ctx, 'borderStyle', 'solid');
}
} else if (data.transitionProp !== undefined) {
this.applyEdit(ctx, 'transitionProperty', data.transitionProp || 'none');
} else if (data.transitionDuration !== undefined) {
this.applyEdit(ctx, 'transitionDuration', data.transitionDuration || '200ms');
} else if (data.transitionEase !== undefined) {
this.applyEdit(ctx, 'transitionTimingFunction', data.transitionEase || 'ease-in-out');
} else {
return;
}
if (ctx.epoch === this.renderEpoch) this.renderContent();
this.onUpdateOverlay();
}
function renderAccordionSection(sectionId, title, statusHtml, bodyHtml) {
const isOpen = this.openSections.has(sectionId);
return `
      <div class="ajeito-accordion-item ${isOpen ? 'ajeito-accordion-item--open' : ''}" data-accordion-id="${sectionId}">
        <div class="ajeito-accordion-header" role="button" tabindex="0" aria-expanded="${isOpen ? 'true' : 'false'}" aria-controls="ajeito-accordion-body-${sectionId}" data-accordion-header="${sectionId}">
          <div class="ajeito-accordion-title">
            <span class="ajeito-accordion-chevron" aria-hidden="true">${AjeitoIcons.chevronRight(12)}</span>
            <span class="ajeito-accordion-heading">${title}</span>
          </div>
          <div class="ajeito-accordion-status">
            ${statusHtml}
          </div>
        </div>
        <div class="ajeito-accordion-body" id="ajeito-accordion-body-${sectionId}"${isOpen ? '' : ' hidden'}>
          ${bodyHtml}
        </div>
      </div>
    `;
}
function renderNumberField(opts) {
const prefix = opts.scrubbable !== false
? `<span class="ajeito-field-prefix ajeito-scrubber-label" title="${SCRUBBER_HINT}">${opts.icon}</span>`
: `<span class="ajeito-field-prefix ajeito-field-prefix--static" aria-hidden="true">${opts.icon}</span>`;
const menuBtn = opts.menuKey
? `<button type="button" class="ajeito-field-menu-btn" data-field-menu="${opts.menuKey}" aria-haspopup="menu" aria-expanded="false" aria-label="Valores de ${opts.label.toLowerCase()}" title="Valores predefinidos">${AjeitoIcons.chevronDown(12)}</button>`
: '';
return `
      <div class="ajeito-prop">
        <label class="ajeito-prop-caption" for="${opts.inputId}">${opts.label}</label>
        <div class="ajeito-field ajeito-scrubber-field" id="${opts.fieldId}">
          ${prefix}
          <input type="number" class="ajeito-field-input" id="${opts.inputId}" value="${opts.value}" inputmode="decimal" />
          <span class="ajeito-field-suffix">${opts.unit}</span>
          ${menuBtn}
        </div>
      </div>`;
}
function renderSelectField(label, valueLabel, menuKey) {
return `
      <div class="ajeito-prop">
        <span class="ajeito-prop-caption">${label}</span>
        <button type="button" class="ajeito-field ajeito-field--select" data-field-menu="${menuKey}" aria-haspopup="menu" aria-expanded="false" aria-label="${label}: ${escapeHtml(valueLabel)}">
          <span class="ajeito-field-value">${escapeHtml(valueLabel)}</span>
          <span class="ajeito-field-chevron" aria-hidden="true">${AjeitoIcons.chevronDown(12)}</span>
        </button>
      </div>`;
}
const VARIABLE_NAME = /^--[\w-]+$/;
const COLLECTION_KEY = 'ajeito:variable-collections';
const COMMON_COLLECTIONS = new Map([
['color', 'Cores'], ['space', 'Espaçamento'], ['spacing', 'Espaçamento'],
['size', 'Dimensões'], ['radius', 'Raios'], ['font', 'Tipografia'], ['text', 'Tipografia'],
['shadow', 'Sombras'], ['duration', 'Animação'],
]);
function readProjectVariables(elements, property) {
if (!elements.length) return [];
const styles = elements.map((el) => getComputedStyle(el));
return Array.from(styles[0]).filter((name) => VARIABLE_NAME.test(name) && !/^--(?:ajeito|tw)-/.test(name))
.map((name) => ({ name, value: styles[0].getPropertyValue(name).trim() }))
.filter(({ name, value }) => value && CSS.supports(property, value) && styles.slice(1).every((style) => {
const candidate = style.getPropertyValue(name).trim();
return candidate && CSS.supports(property, candidate);
}))
.sort((a, b) => a.name.localeCompare(b.name));
}
class VariableCollections {
custom = new Map();
constructor() {
try {
const entries = JSON.parse(localStorage.getItem(COLLECTION_KEY) || '[]');
if (Array.isArray(entries)) for (const entry of entries) {
if (Array.isArray(entry) && typeof entry[0] === 'string' && VARIABLE_NAME.test(entry[0]) &&
typeof entry[1] === 'string' && entry[1].length <= 48 && entry[1].trim()) {
this.custom.set(entry[0], entry[1].trim());
}
}
} catch {  }
}
collectionFor(name) {
const explicit = this.custom.get(name);
if (explicit) return explicit;
const family = /^--([\w]+)-/.exec(name)?.[1];
return family ? COMMON_COLLECTIONS.get(family) || family : 'Geral';
}
move(name, collection) {
if (!VARIABLE_NAME.test(name)) return;
const label = collection.trim().slice(0, 48);
if (label) this.custom.set(name, label);
else this.custom.delete(name);
try { localStorage.setItem(COLLECTION_KEY, JSON.stringify([...this.custom])); } catch {  }
}
}
const THEME_ATTRIBUTES = [
'data-theme',
'data-mode',
'data-color-scheme',
'data-bs-theme'
];
const SELECTOR_MODE = /^(?:(html|body|:root))?(?:\.(light|dark)|\[(data-theme|data-mode|data-color-scheme|data-bs-theme)\s*=\s*(?:"([\w-]+)"|'([\w-]+)'|([\w-]+))\])$/i;
const MEDIA_SCHEME = /\(\s*prefers-color-scheme\s*:\s*(light|dark)\s*\)/gi;
function discoverModes(doc) {
const { documentElement: root, body } = doc;
const inventory = {
values: new Set(),
classes: new Set(),
attributes: new Map(),
media: new Set()
};
const addSchemes = ()=>{
inventory.values.add('light');
inventory.values.add('dark');
};
const addAttribute = (element, attribute, value)=>{
const attributes = inventory.attributes.get(element) || new Map();
const values = attributes.get(attribute) || new Set();
values.add(value);
attributes.set(attribute, values);
inventory.attributes.set(element, attributes);
if (value === 'light' || value === 'dark') addSchemes();
else if (value !== 'system' && value !== 'auto') inventory.values.add(value);
};
const addMedia = (media)=>{
if (!media.mediaText.match(MEDIA_SCHEME)) return;
inventory.media.add(media);
addSchemes();
};
const seen = new Set();
const visitSheet = (sheet)=>{
if (seen.has(sheet) || sheet.disabled || sheet.ownerNode?.id === 'ajeito-preview-sheet') return;
seen.add(sheet);
try {
visitRules(sheet.cssRules);
} catch  {}
addMedia(sheet.media);
};
const visitRules = (rules)=>{
for (const rule of Array.from(rules)){
if (rule instanceof CSSMediaRule || rule instanceof CSSImportRule) addMedia(rule.media);
if (rule instanceof CSSImportRule && rule.styleSheet) visitSheet(rule.styleSheet);
if (rule instanceof CSSStyleRule) {
for (const selector of rule.selectorText.split(',')){
const match = SELECTOR_MODE.exec(selector.trim());
if (!match) continue;
const [, prefix, className, attribute, doubleQuoted, singleQuoted, unquoted] = match;
if (className) {
inventory.classes.add(prefix === 'body' || !prefix && !root.classList.contains(className) && body?.classList.contains(className) ? body : root);
addSchemes();
} else {
const element = prefix === 'body' || !prefix && !root.hasAttribute(attribute) && body?.hasAttribute(attribute) ? body : root;
addAttribute(element, attribute, doubleQuoted ?? singleQuoted ?? unquoted);
}
}
}
if ('cssRules' in rule) visitRules(rule.cssRules);
}
};
for (const element of [
root,
body
].filter(Boolean)){
if (element.matches('.dark, .light')) {
inventory.classes.add(element);
addSchemes();
}
for (const attribute of THEME_ATTRIBUTES){
const value = element.getAttribute(attribute);
if (value === 'light' || value === 'dark') addAttribute(element, attribute, value);
}
}
for (const sheet of [
...Array.from(doc.styleSheets),
...doc.adoptedStyleSheets || []
])visitSheet(sheet);
return inventory;
}
class VariableModePreview {
doc;
active = '';
inventory;
restorable = [];
constructor(doc) {
this.doc = doc;
}
modes() {
if (!this.active || !this.inventory) this.inventory = discoverModes(this.doc);
return [
...this.inventory.values
].sort((a, b)=>a.localeCompare(b));
}
setMode(mode) {
for (const restore of this.restorable.splice(0).reverse())restore();
this.active = '';
if (!mode) return;
const inventory = this.inventory = discoverModes(this.doc);
if (!inventory.values.has(mode)) return;
this.active = mode;
const scheme = mode === 'light' || mode === 'dark' ? mode : null;
if (scheme) {
for (const element of inventory.classes){
for (const name of [
'light',
'dark'
]){
this.override(()=>element.classList.contains(name), (value)=>{
element.classList.toggle(name, value);
}, name === scheme);
}
}
for (const query of inventory.media){
const preview = query.mediaText.replace(MEDIA_SCHEME, (_whole, name)=>name.toLowerCase() === scheme ? '(min-width: 0px)' : '(width < 0px)');
this.override(()=>query.mediaText, (value)=>{
query.mediaText = value;
}, preview);
}
const style = this.doc.documentElement.style;
this.override(()=>style.colorScheme, (value)=>{
style.colorScheme = value;
}, scheme);
}
for (const [element, attributes] of inventory.attributes){
for (const [attribute, known] of attributes){
if (!known.has(mode) && !(scheme && (known.has('light') || known.has('dark')))) continue;
this.override(()=>element.getAttribute(attribute), (value)=>{
if (value === null) element.removeAttribute(attribute);
else element.setAttribute(attribute, value);
}, mode);
}
}
}
override(read, write, value) {
try {
const previous = read();
if (previous === value) return;
write(value);
const applied = read();
if (applied !== previous) this.restorable.push(()=>{
try {
if (read() === applied) write(previous);
} catch  {}
});
} catch  {}
}
}
const PROPERTIES = {
backgroundColor: ['background-color', 'Cor do fundo'], color: ['color', 'Cor do texto'],
borderColor: ['border-color', 'Cor da borda'], borderRadius: ['border-radius', 'Raio da borda'],
borderWidth: ['border-width', 'Espessura da borda'], boxShadow: ['box-shadow', 'Sombra'],
width: ['width', 'Largura'], height: ['height', 'Altura'],
minWidth: ['min-width', 'Largura mínima'], minHeight: ['min-height', 'Altura mínima'],
maxWidth: ['max-width', 'Largura máxima'], maxHeight: ['max-height', 'Altura máxima'],
gap: ['gap', 'Intervalo'], padding: ['padding', 'Preenchimento'], margin: ['margin', 'Margem'],
fontFamily: ['font-family', 'Família tipográfica'], fontSize: ['font-size', 'Tamanho do texto'],
fontWeight: ['font-weight', 'Peso do texto'], lineHeight: ['line-height', 'Altura da linha'],
letterSpacing: ['letter-spacing', 'Espaçamento entre letras'], opacity: ['opacity', 'Opacidade'],
};
class DesignSystemControls {
collections = new VariableCollections();
mode = new VariableModePreview(document);
property = 'backgroundColor';
collection = '';
token = '';
}
function option(value, label, current) {
return `<option value="${escapeHtml(value)}"${value === current ? ' selected' : ''}>${escapeHtml(label)}</option>`;
}
function renderComponentVariants(el) {
const owner = findComponentVariantOwner(el);
if (!owner) return '';
if (owner !== el) return this.renderAccordionSection('component-variants', 'Variantes do componente', '',
'<button type="button" class="ajeito-btn" id="ajeito-variant-owner">Selecionar instância</button>');
const fields = readComponentFields(el);
if (!fields.length) return '';
const controls = fields.map((field) => {
const label = escapeHtml(field.label);
const key = escapeHtml(field.prop);
const value = readComponentValue(field);
if (field.type === 'choice') {
const current = typeof value === 'string' ? value : null;
const unavailable = current !== null && !field.options?.some(([choice]) => choice === current);
const choices = field.options?.map(([choice, text]) => option(choice, text, current)).join('') || '';
return `<div class="ajeito-prop"><label for="ajeito-component-${key}" class="ajeito-prop-caption">${label}</label>
        <select id="ajeito-component-${key}" class="ajeito-field ajeito-field--native-select" data-ajeito-component-field="${key}">
          ${option('', 'Padrão do componente', current === null ? '' : null)}${unavailable ? `<option disabled selected>${escapeHtml(current || 'Valor vazio')}</option>` : ''}${choices}
        </select></div>`;
}
if (field.type === 'text') {
return `<form class="ajeito-design-form" data-ajeito-component-text="${key}">
        <div class="ajeito-prop"><label for="ajeito-component-text-${key}" class="ajeito-prop-caption">${label}</label>
          <textarea id="ajeito-component-text-${key}" name="text" rows="1" class="ajeito-field ajeito-field-input" maxlength="500">\n${escapeHtml(String(value))}</textarea></div>
        <button type="submit" class="ajeito-btn" aria-label="Aplicar ${label}">Aplicar</button></form>`;
}
return `<label class="ajeito-design-checkbox"><input type="checkbox" data-ajeito-component-field="${key}"${value ? ' checked' : ''}> ${label}</label>`;
});
return this.renderAccordionSection('component-variants', 'Variantes do componente', '', `<div class="ajeito-design-fields">${controls.join('')}</div>`);
}
function openComponentTextControl(el) {
if (!el.hasAttribute?.('data-ajeito-slot')) return false;
const owner = findComponentVariantOwner(el);
const field = owner && readComponentFields(owner).find((item) => item.type === 'text' && item.element === el);
if (!owner || !field) return false;
const selected = this.renderEditCtx;
if (selected?.primary !== owner || selected.targets.length !== 1) {
if (this.onSelectElement) this.onSelectElement(owner);
else this.showForElement(owner);
}
if (this.renderEditCtx?.primary !== owner) return true;
if (this.store.getRecordForElement(owner)?.behaviorContext.activeStateTarget !== 'default') {
this.store.setElementStateTarget(owner, 'default');
this.onUpdateOverlay();
}
this.currentTab = 'design';
this.openSections.add('component-variants');
this.refresh();
this.hudEl.querySelector(`#ajeito-component-text-${field.prop}`)?.focus();
return true;
}
function renderVariableControls(v) {
if (v.el.getRootNode() !== document) return '';
if (!this.openSections.has('variables')) return this.renderAccordionSection('variables', 'Variáveis', '', '');
const settings = this.designSystem;
const record = this.store.getRecordForElement(v.el);
const diff = record?.cascadeDiffs?.[v.activeTarget]?.[settings.property];
const bound = /^var\((--[\w-]+)\)$/.exec(diff?.after || (v.activeTarget === 'default' ? v.el.style.getPropertyValue(PROPERTIES[settings.property][0]) : ''))?.[1];
const tokens = readProjectVariables(v.targets, PROPERTIES[settings.property][0]);
const byCollection = new Map();
for (const token of tokens) {
const group = settings.collections.collectionFor(token.name);
const entries = byCollection.get(group) || [];
entries.push(token);
byCollection.set(group, entries);
}
const groupNames = [...byCollection.keys()].sort((a, b) => a.localeCompare(b, 'pt-BR'));
const collection = byCollection.has(settings.collection) ? settings.collection : '';
const visibleGroups = collection ? [collection] : groupNames;
const choices = visibleGroups.flatMap((group) => byCollection.get(group) || []);
const token = choices.some((item) => item.name === settings.token) ? settings.token : bound || '';
const modes = settings.mode.modes();
const modeName = (mode) => mode === 'light' ? 'Claro' : mode === 'dark' ? 'Escuro' : mode;
return this.renderAccordionSection('variables', 'Variáveis', '', `<div class="ajeito-design-fields">
    ${modes.length ? `<div class="ajeito-prop"><label for="ajeito-variable-mode" class="ajeito-prop-caption">Modo da página</label>
      <select id="ajeito-variable-mode" class="ajeito-field ajeito-field--native-select">
        ${option('', 'Modo do projeto', settings.mode.active)}${modes.map((mode) => option(mode, modeName(mode), settings.mode.active)).join('')}
      </select></div>` : ''}
    <div class="ajeito-prop-grid">
      <div class="ajeito-prop"><label for="ajeito-variable-property" class="ajeito-prop-caption">Propriedade</label>
        <select id="ajeito-variable-property" class="ajeito-field ajeito-field--native-select">
          ${Object.entries(PROPERTIES).map(([key, [, label]]) => option(key, label, settings.property)).join('')}
        </select></div>
      <div class="ajeito-prop"><label for="ajeito-variable-collection" class="ajeito-prop-caption">Coleção</label>
        <select id="ajeito-variable-collection" class="ajeito-field ajeito-field--native-select">
          ${option('', 'Todas', collection)}${groupNames.map((group) => option(group, group, collection)).join('')}
        </select></div>
    </div>
    ${choices.length ? `<div class="ajeito-prop"><label for="ajeito-variable-token" class="ajeito-prop-caption">Variável</label>
      <select id="ajeito-variable-token" class="ajeito-field ajeito-field--native-select">
        ${option('', 'Selecionar variável', token)}${visibleGroups.map((group) => `<optgroup label="${escapeHtml(group)}">${
byCollection.get(group)?.map(({ name, value }) => option(name, `${name} · ${value.slice(0, 55)}`, token)).join('')
}</optgroup>`).join('')}
      </select></div>` : '<p class="ajeito-scope-explanation">Nenhuma variável disponível para esta propriedade.</p>'}
    <div class="ajeito-layout-actions">
      ${choices.length ? '<button id="ajeito-variable-bind" type="button" class="ajeito-btn">Vincular</button>' : ''}
      ${bound && !diff?.isPreloaded && diff ? '<button id="ajeito-variable-unbind" type="button" class="ajeito-btn">Remover vínculo</button>' : ''}
    </div>
    ${bound ? `<p class="ajeito-scope-explanation">Vínculo atual <code>${escapeHtml(bound)}</code></p>` : ''}
    ${choices.length ? `<form id="ajeito-variable-move" class="ajeito-design-form">
      <label class="ajeito-prop"><span class="ajeito-prop-caption">Destino da variável</span>
        <input name="collection" maxlength="48" placeholder="Coleção padrão" class="ajeito-field ajeito-field-input"></label>
      <button type="submit" class="ajeito-btn">Mover variável</button>
    </form>` : ''}
  </div>`);
}
function bindDesignSystemControls(b) {
const { el, ctx, isLive, edit } = b;
const settings = this.designSystem;
const select = (id) => this.hudEl.querySelector(`#ajeito-variable-${id}`);
const refresh = (selector) => {
this.onUpdateOverlay();
this.refresh();
this.hudEl.querySelector(selector)?.focus();
};
this.hudEl.querySelector('#ajeito-variant-owner')?.addEventListener('click', () => {
const owner = findComponentVariantOwner(el);
if (isLive() && owner?.isConnected) this.onSelectElement?.(owner);
});
for (const field of this.hudEl.querySelectorAll('[data-ajeito-component-field]')) {
field.addEventListener('change', () => {
const key = field.dataset.ajeitoComponentField;
const value = field.tagName === 'INPUT' ? (field).checked : field.value || null;
if (isLive() && this.store.recordComponentChange(el, key, value)) refresh(`[data-ajeito-component-field="${key}"]`);
});
}
for (const form of this.hudEl.querySelectorAll('[data-ajeito-component-text]')) {
form.addEventListener('submit', (event) => {
event.preventDefault();
const key = form.dataset.ajeitoComponentText;
const value = new FormData(form).get('text');
if (isLive() && typeof value === 'string' && this.store.recordComponentChange(el, key, value)) {
refresh(`#ajeito-component-text-${key}`);
}
});
}
for (const key of ['property', 'collection', 'mode']) {
select(key)?.addEventListener('change', (event) => {
if (!isLive()) return;
const value = (event.currentTarget).value;
if (key === 'property' && Object.hasOwn(PROPERTIES, value)) {
settings.property = value;
settings.collection = '';
}
if (key === 'collection') settings.collection = value;
if (key === 'mode') {
settings.mode.setMode(value);
this.store.invalidateComputedStyles();
}
settings.token = '';
refresh(`#ajeito-variable-${key}`);
});
}
const chosen = select('token');
const bind = this.hudEl.querySelector('#ajeito-variable-bind');
const move = this.hudEl.querySelector('#ajeito-variable-move');
const syncButtons = () => {
if (bind) bind.disabled = !chosen?.value;
const submit = move?.querySelector('button');
if (submit) submit.disabled = !chosen?.value;
};
chosen?.addEventListener('change', () => {
if (!isLive()) return;
settings.token = chosen.value;
syncButtons();
});
syncButtons();
bind?.addEventListener('click', () => {
const name = chosen?.value;
if (!isLive() || !name || !ctx.targets.every((target) => target.isConnected)) return;
if (!readProjectVariables(ctx.targets, PROPERTIES[settings.property][0]).some((token) => token.name === name)) return;
this.store.batchLayoutEdit(() => edit(settings.property, `var(${name})`, {
tokenName: name, exactValueRequested: false, actionType: 'style-changed',
}));
refresh('#ajeito-variable-token');
});
this.hudEl.querySelector('#ajeito-variable-unbind')?.addEventListener('click', () => {
if (!isLive()) return;
const stateTarget = b.stateTargetNow();
this.store.batchLayoutEdit(() => {
for (const target of ctx.targets) {
const change = this.store.getRecordForElement(target)?.cascadeDiffs?.[stateTarget]?.[settings.property];
if (change && !change.isPreloaded && change.tokenName?.startsWith('--')) {
this.store.recordStyleChange(target, settings.property, change.before, { stateTarget, actionType: 'style-changed' });
}
}
});
refresh('#ajeito-variable-token');
});
move?.addEventListener('submit', (event) => {
event.preventDefault();
const collection = new FormData(move).get('collection');
if (!isLive() || !chosen?.value || typeof collection !== 'string') return;
settings.collections.move(chosen.value, collection);
settings.token = chosen.value;
settings.collection = settings.collections.collectionFor(chosen.value);
refresh('#ajeito-variable-collection');
});
}
function findFirstEditableTextNode(node) {
if (node.nodeType === 3 ) {
if ((node.textContent || '').trim().length > 0) {
return node;
}
}
for (let i = 0; i < node.childNodes.length; i++) {
const child = node.childNodes[i];
if (child.nodeType === 1 ) {
const childEl = child;
if (
childEl.getAttribute('contenteditable') === 'false' ||
childEl.getAttribute('data-ajeito-preserved') === 'true'
) {
continue;
}
}
const found = this.findFirstEditableTextNode(child);
if (found) return found;
}
return null;
}
function toggleInlineCodeFormat(containerEl) {
if (typeof window === 'undefined') return;
const sel = window.getSelection();
if (!sel || sel.rangeCount === 0) return;
const range = sel.getRangeAt(0);
let parent = sel.anchorNode?.parentElement;
let codeEl = null;
while (parent && containerEl.contains(parent)) {
if (parent.tagName === 'CODE') {
codeEl = parent;
break;
}
parent = parent.parentElement;
}
if (codeEl) {
const parentNode = codeEl.parentNode;
if (parentNode) {
while (codeEl.firstChild) {
parentNode.insertBefore(codeEl.firstChild, codeEl);
}
parentNode.removeChild(codeEl);
}
} else if (!range.collapsed) {
const content = range.extractContents();
const codeNode = document.createElement('code');
codeNode.appendChild(content);
range.insertNode(codeNode);
range.selectNodeContents(codeNode);
}
}
function removeInlineToolbar() {
if (this.inlineToolbarEl) {
this.inlineToolbarEl.remove();
this.inlineToolbarEl = null;
}
}
function enableInlineTextEdit(el) {
if (this.activeInlineEdit) {
this.finishCurrentInlineEdit();
}
if (openComponentTextControl.call(this, el)) return;
const originalHtml = el.innerHTML;
const originalText = el.textContent || '';
this.removeInlineToolbar();
const preservedChildren = detectPreservedChildren(el);
const interpInfo = detectInterpolations(el);
const hasPreserved = preservedChildren.length > 0;
const hasInterp = interpInfo.hasInterpolations;
const protectedElements = [];
Array.from(el.childNodes).forEach((node) => {
if (node.nodeType === 1 ) {
const childEl = node;
const tag = childEl.tagName.toLowerCase();
const isRichTextFormatTag = ['strong', 'b', 'em', 'i', 'u', 'code', 's', 'del', 'br'].includes(tag);
if (!isRichTextFormatTag) {
protectedElements.push({
el: childEl,
prevContentEditable: childEl.getAttribute('contenteditable'),
hadInlineStyle: childEl.hasAttribute('style'),
prevUserSelect: childEl.style.userSelect,
prevPointerEvents: childEl.style.pointerEvents,
});
childEl.setAttribute('contenteditable', 'false');
childEl.setAttribute('data-ajeito-preserved', 'true');
childEl.style.userSelect = 'none';
childEl.style.pointerEvents = 'none';
}
}
});
const prevContentEditableAttr = el.getAttribute('contenteditable');
const restoreContentEditable = () => {
if (prevContentEditableAttr === null) {
el.removeAttribute('contenteditable');
} else {
el.setAttribute('contenteditable', prevContentEditableAttr);
}
};
this.shield.setInlineEditingText(true);
el.setAttribute('contenteditable', 'true');
if (typeof el.focus === 'function') el.focus();
if (typeof window !== 'undefined' && typeof window.getSelection === 'function' && typeof document.createRange === 'function') {
const selection = window.getSelection();
if (selection) {
const range = document.createRange();
const targetTextNode = this.findFirstEditableTextNode(el);
if (targetTextNode) {
range.selectNodeContents(targetTextNode);
} else {
range.selectNodeContents(el);
}
selection.removeAllRanges();
selection.addRange(range);
}
}
let toolbar = null;
let positionToolbar = () => {};
let updateButtonStates = () => {};
if (typeof document !== 'undefined' && typeof document.createElement === 'function' && this.uiLayer) {
toolbar = document.createElement('div');
toolbar.className = 'ajeito-inline-toolbar';
let badgesHtml = '';
if (hasPreserved) {
const count = preservedChildren.length;
const label = count === 1 ? '1 ícone preservado' : `${count} ícones preservados`;
badgesHtml += `<span class="ajeito-inline-badge ajeito-inline-badge--preserved" title="Ícones e filhos JSX ficam protegidos durante a edição">${AjeitoIcons.lock(10)}${label}</span>`;
}
if (hasInterp) {
badgesHtml += `<span class="ajeito-inline-badge ajeito-inline-badge--interp" title="Expressão dinâmica detectada — será mantida no código">${AjeitoIcons.code(10)}Expressão JSX</span>`;
}
toolbar.setAttribute('role', 'toolbar');
toolbar.setAttribute('aria-label', 'Formatação do texto');
toolbar.innerHTML = `
        ${badgesHtml ? `${badgesHtml}<div class="ajeito-inline-divider" aria-hidden="true"></div>` : ''}
        <div class="ajeito-inline-group">
          <button type="button" class="ajeito-inline-btn" data-cmd="bold" aria-label="Negrito (Ctrl+B)" title="Negrito (Ctrl+B)">${AjeitoIcons.bold(14)}</button>
          <button type="button" class="ajeito-inline-btn" data-cmd="italic" aria-label="Itálico (Ctrl+I)" title="Itálico (Ctrl+I)">${AjeitoIcons.italic(14)}</button>
          <button type="button" class="ajeito-inline-btn" data-cmd="underline" aria-label="Sublinhado (Ctrl+U)" title="Sublinhado (Ctrl+U)">${AjeitoIcons.underline(14)}</button>
          <button type="button" class="ajeito-inline-btn" data-cmd="code" aria-label="Código (Ctrl+E)" title="Código (Ctrl+E)">${AjeitoIcons.code(14)}</button>
        </div>
        <div class="ajeito-inline-divider" aria-hidden="true"></div>
        <button type="button" class="ajeito-inline-action ajeito-inline-action--confirm" data-action="confirm" aria-label="Confirmar (Enter)" title="Confirmar (Enter)">${AjeitoIcons.check(14)}</button>
        <button type="button" class="ajeito-inline-action ajeito-inline-action--cancel" data-action="cancel" aria-label="Cancelar (Esc)" title="Cancelar (Esc)">${AjeitoIcons.x(14)}</button>
      `;
this.uiLayer.appendChild(toolbar);
this.inlineToolbarEl = toolbar;
positionToolbar = () => {
if (!toolbar || typeof el.getBoundingClientRect !== 'function') return;
const rect = el.getBoundingClientRect();
const tbWidth = toolbar.offsetWidth || 230;
const winWidth = typeof window !== 'undefined' ? window.innerWidth : 1024;
let left = rect.left + rect.width / 2 - tbWidth / 2;
left = Math.max(12, Math.min(winWidth - tbWidth - 12, left));
let top = rect.top - 42;
if (top < 10) {
top = rect.bottom + 8;
}
toolbar.style.left = `${Math.round(left)}px`;
toolbar.style.top = `${Math.round(top)}px`;
};
positionToolbar();
updateButtonStates = () => {
if (!toolbar || typeof document.queryCommandState !== 'function') return;
const isBold = document.queryCommandState('bold');
const isItalic = document.queryCommandState('italic');
const isUnderline = document.queryCommandState('underline');
const setPressed = (cmd, on) => {
const btn = toolbar?.querySelector(`[data-cmd="${cmd}"]`);
btn?.classList.toggle('ajeito-inline-btn--active', on);
btn?.setAttribute('aria-pressed', on ? 'true' : 'false');
};
setPressed('bold', Boolean(isBold));
setPressed('italic', Boolean(isItalic));
setPressed('underline', Boolean(isUnderline));
};
toolbar.addEventListener('mousedown', (e) => {
e.preventDefault();
e.stopPropagation();
const target = (e.target)?.closest('button');
if (!target) return;
const cmd = target.dataset.cmd;
const action = target.dataset.action;
if (cmd === 'bold' || cmd === 'italic' || cmd === 'underline') {
if (typeof document.execCommand === 'function') {
document.execCommand(cmd, false);
updateButtonStates();
}
} else if (cmd === 'code') {
this.toggleInlineCodeFormat(el);
} else if (action === 'confirm') {
finishEdit();
} else if (action === 'cancel') {
cancelEdit();
}
});
}
const cleanupProtectedElements = () => {
protectedElements.forEach(({ el: child, prevContentEditable, hadInlineStyle, prevUserSelect, prevPointerEvents }) => {
if (prevContentEditable !== null) {
child.setAttribute('contenteditable', prevContentEditable);
} else {
child.removeAttribute('contenteditable');
}
child.removeAttribute('data-ajeito-preserved');
child.style.userSelect = prevUserSelect;
child.style.pointerEvents = prevPointerEvents;
if (!hadInlineStyle && !child.style.cssText) child.removeAttribute('style');
});
};
let isDone = false;
const onWindowPointerDown = (e) => {
const target = e.target;
if (!target) return;
if (el.contains(target) || (toolbar && toolbar.contains(target))) {
return;
}
finishEdit();
};
if (typeof window !== 'undefined') {
window.addEventListener('pointerdown', onWindowPointerDown, true);
}
const cancelEdit = () => {
if (isDone) return;
isDone = true;
if (typeof window !== 'undefined') {
window.removeEventListener('pointerdown', onWindowPointerDown, true);
}
this.activeInlineEdit = null;
el.removeEventListener('blur', onBlur);
el.removeEventListener('keydown', onKey);
if (typeof document !== 'undefined') {
document.removeEventListener('selectionchange', updateButtonStates);
}
el.innerHTML = originalHtml;
cleanupProtectedElements();
restoreContentEditable();
this.shield.setInlineEditingText(false);
this.removeInlineToolbar();
this.onUpdateOverlay();
};
const finishEdit = () => {
if (isDone) return;
isDone = true;
if (typeof window !== 'undefined') {
window.removeEventListener('pointerdown', onWindowPointerDown, true);
}
this.activeInlineEdit = null;
el.removeEventListener('blur', onBlur);
el.removeEventListener('keydown', onKey);
if (typeof document !== 'undefined') {
document.removeEventListener('selectionchange', updateButtonStates);
}
cleanupProtectedElements();
restoreContentEditable();
this.shield.setInlineEditingText(false);
this.removeInlineToolbar();
const updatedText = el.textContent || '';
const updatedHtml = el.innerHTML;
const richTextTags = extractRichTextTags(el);
if (originalText !== updatedText || originalHtml !== updatedHtml) {
this.store.recordTextChange(el, originalText, updatedText, {
originalHtml,
currentHtml: updatedHtml,
preservedChildren,
hasInterpolations: hasInterp,
interpolationHints: interpInfo.interpolationHints,
richTextTags,
});
}
this.onUpdateOverlay();
};
const onBlur = (e) => {
if (toolbar && e.relatedTarget && toolbar.contains(e.relatedTarget)) {
return;
}
finishEdit();
};
const onKey = (e) => {
if (e.isComposing || e.keyCode === 229) return;
const restoreFocus = () => {
const edit = this.hudEl?.querySelector('#ajeito-hud-edit-text');
const target = edit?.getClientRects().length ? edit : this.hudEl?.querySelector('#ajeito-hud-close');
target?.focus({ preventScroll: true });
};
if (el.tagName === 'BUTTON' && e.key === ' ' && !e.isComposing && !e.ctrlKey && !e.metaKey && !e.altKey) {
e.preventDefault();
e.stopPropagation();
if (typeof document.execCommand === 'function') document.execCommand('insertText', false, ' ');
return;
}
const isMac = typeof navigator !== 'undefined' && /mac/i.test(navigator.platform);
const mod = isMac ? e.metaKey : e.ctrlKey;
if (mod && e.key.toLowerCase() === 'b') {
e.preventDefault();
if (typeof document.execCommand === 'function') {
document.execCommand('bold', false);
updateButtonStates();
}
} else if (mod && e.key.toLowerCase() === 'i') {
e.preventDefault();
if (typeof document.execCommand === 'function') {
document.execCommand('italic', false);
updateButtonStates();
}
} else if (mod && e.key.toLowerCase() === 'u') {
e.preventDefault();
if (typeof document.execCommand === 'function') {
document.execCommand('underline', false);
updateButtonStates();
}
} else if (mod && (e.key === '`' || e.key.toLowerCase() === 'e')) {
e.preventDefault();
this.toggleInlineCodeFormat(el);
} else if (e.key === 'Enter') {
if (!e.shiftKey) {
e.preventDefault();
finishEdit();
restoreFocus();
}
} else if (e.key === 'Escape') {
e.preventDefault();
cancelEdit();
restoreFocus();
}
};
el.addEventListener('blur', onBlur);
el.addEventListener('keydown', onKey);
if (typeof document !== 'undefined') {
document.addEventListener('selectionchange', updateButtonStates);
}
this.activeInlineEdit = {
element: el,
finish: finishEdit,
cancel: cancelEdit,
};
}
const FONT_FAMILY_PRESETS = [
{
key: 'sans',
label: 'Sans',
value: 'ui-sans-serif, system-ui, sans-serif, "Apple Color Emoji", "Segoe UI Emoji", "Segoe UI Symbol", "Noto Color Emoji"',
intent: 'font-sans',
},
{
key: 'serif',
label: 'Serif',
value: 'ui-serif, Georgia, Cambria, "Times New Roman", Times, serif',
intent: 'font-serif',
},
{
key: 'mono',
label: 'Mono',
value: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace',
intent: 'font-mono',
},
];
const FONT_FAMILY_DEFAULT_LABEL = 'Padrão do elemento';
function normalizeFontFamilyList(value) {
return String(value || '')
.toLowerCase()
.replace(/["']/g, '')
.split(',')
.map((part) => part.trim())
.filter(Boolean)
.join(',');
}
function classifyFontFamily(value) {
const normalized = normalizeFontFamilyList(value);
if (!normalized) return null;
const hit = FONT_FAMILY_PRESETS.find((p) => normalizeFontFamilyList(p.value) === normalized);
return hit ? hit.key : null;
}
function firstFontFamilyName(value) {
const first = splitFontFamilyList(String(value || ''))[0] || '';
return first.replace(/^["']|["']$/g, '').trim();
}
function fontFamilyLabel(value, hasOverride) {
if (!hasOverride) return FONT_FAMILY_DEFAULT_LABEL;
const key = classifyFontFamily(value);
const preset = FONT_FAMILY_PRESETS.find((p) => p.key === key);
if (preset) return preset.label;
return firstFontFamilyName(value) || FONT_FAMILY_DEFAULT_LABEL;
}
function splitFontFamilyList(value) {
const parts = [];
let current = '';
let quote = '';
let depth = 0;
for (const ch of value) {
if (quote) {
current += ch;
if (ch === quote) quote = '';
continue;
}
if (ch === '"' || ch === "'") {
quote = ch;
current += ch;
} else if (ch === '(') {
depth += 1;
current += ch;
} else if (ch === ')') {
depth -= 1;
current += ch;
} else if (ch === ',' && depth === 0) {
parts.push(current.trim());
current = '';
} else {
current += ch;
}
}
parts.push(current.trim());
return parts;
}
 
const FONT_FAMILY_MAX_LENGTH = 200;
const FONT_IDENT = '-?[A-Za-z_\\u00A0-\\uFFFF][\\w\\u00A0-\\uFFFF-]*';
const UNQUOTED_FAMILY_RE = new RegExp('^' + FONT_IDENT + '(?:\\s+' + FONT_IDENT + ')*$');
const QUOTED_FAMILY_RE = /^(?:"[^"\\\n]+"|'[^'\\\n]+')$/;
const VAR_FAMILY_RE = /^var\(\s*--[\w-]+\s*(?:,\s*[^()]+)?\)$/;
function validateFontFamilyInput(raw) {
const text = typeof raw === 'string' ? raw.trim() : '';
if (!text) return { ok: false, reason: 'empty' };
const invalid = (message) => ({ ok: false, reason: 'invalid', message });
if (text.length > FONT_FAMILY_MAX_LENGTH) return invalid(`Use até ${FONT_FAMILY_MAX_LENGTH} caracteres.`);
if (/[;{}<>\\@\u0000-\u001f]/.test(text) || /!\s*important|url\s*\(|expression\s*\(/i.test(text)) {
return invalid('Use só nomes de fonte separados por vírgula.');
}
const families = splitFontFamilyList(text);
for (const family of families) {
if (!family) return invalid('Há uma vírgula sobrando ou um nome vazio.');
if (!(UNQUOTED_FAMILY_RE.test(family) || QUOTED_FAMILY_RE.test(family) || VAR_FAMILY_RE.test(family))) {
return invalid('Nome inválido. Ex.: Inter, "Open Sans", sans-serif');
}
}
const value = families.join(', ');
if (typeof CSS !== 'undefined' && typeof CSS.supports === 'function' && !CSS.supports('font-family', value)) {
return invalid('O navegador não aceitou esse valor.');
}
return { ok: true, value };
}
       
function registerFieldMenuPresets(values) {
const {
currentGap,
currentPadding,
currentFontWeight,
currentFontFamilyKey,
fontFamilyIsDefault,
currentFontSize,
currentBorderWidth,
currentRadius,
currentOpacity,
currentCursor,
currentTransProp,
currentTransDurMs,
currentTransEase,
} = values;
this.fieldMenus.set(
'gap',
[0, 4, 8, 12, 16, 24, 32]
.map((v) => renderMenuItem(`data-prop="gap" data-val="${v}px"`, `${v}`, currentGap === v, 'px'))
.join('')
);
this.fieldMenus.set(
'padding',
[0, 4, 8, 12, 16, 24, 32]
.map((v) => renderMenuItem(`data-prop="padding" data-val="${v}px"`, `${v}`, currentPadding === v, 'px'))
.join('')
);
this.fieldMenus.set(
'fontWeight',
[
{ val: '400', label: 'Regular' },
{ val: '500', label: 'Médio' },
{ val: '600', label: 'Semibold' },
{ val: '700', label: 'Negrito' },
]
.map((w) => renderMenuItem(`data-prop="fontWeight" data-val="${w.val}"`, w.label, currentFontWeight === w.val, w.val))
.join('')
);
this.fieldMenus.set('fontFamily', buildFontFamilyMenuHtml(currentFontFamilyKey, fontFamilyIsDefault));
this.fieldMenus.set(
'fontSize',
[12, 14, 16, 18, 20, 24]
.map((s) => renderMenuItem(`data-prop="fontSize" data-val="${s}px"`, `${s}`, currentFontSize === s, 'px'))
.join('')
);
this.fieldMenus.set(
'borderWidth',
[0, 1, 2, 4]
.map((bw) => renderMenuItem(`data-prop="borderWidth" data-val="${bw}px"`, `${bw}`, currentBorderWidth === bw, 'px'))
.join('')
);
this.fieldMenus.set(
'borderRadius',
[0, 4, 8, 12, 16, 9999]
.map((v) =>
renderMenuItem(
`data-prop="borderRadius" data-val="${v}px"`,
v === 9999 ? 'Total' : `${v}`,
v === 9999 ? currentRadius >= 9999 : currentRadius === v,
v === 9999 ? '9999' : 'px'
)
)
.join('')
);
this.fieldMenus.set(
'opacity',
[
{ val: '1', label: '100' },
{ val: '0.75', label: '75' },
{ val: '0.6', label: '60' },
{ val: '0.5', label: '50' },
{ val: '0.25', label: '25' },
]
.map((op) => renderMenuItem(`data-prop="opacity" data-val="${op.val}"`, op.label, String(currentOpacity) === op.val, '%'))
.join('')
);
this.fieldMenus.set(
'cursor',
[
{ val: 'default', label: 'Padrão' },
{ val: 'pointer', label: 'Mão' },
{ val: 'not-allowed', label: 'Bloqueado' },
]
.map((c) => renderMenuItem(`data-prop="cursor" data-val="${c.val}"`, c.label, currentCursor === c.val, c.val))
.join('')
);
this.fieldMenus.set(
'transitionProperty',
[
{ val: 'none', label: 'Nenhuma' },
{ val: 'colors', label: 'Cores' },
{ val: 'all', label: 'Tudo' },
{ val: 'opacity', label: 'Opacidade' },
{ val: 'transform', label: 'Transformação' },
]
.map((p) => renderMenuItem(`data-transition-prop="${p.val}"`, p.label, currentTransProp === p.val))
.join('')
);
this.fieldMenus.set(
'transitionDuration',
[
{ val: '150ms', ms: 150 },
{ val: '200ms', ms: 200 },
{ val: '300ms', ms: 300 },
{ val: '500ms', ms: 500 },
]
.map((d) => renderMenuItem(`data-transition-duration="${d.val}"`, `${d.ms}`, currentTransDurMs === d.ms, 'ms'))
.join('')
);
this.fieldMenus.set(
'transitionEase',
[
{ val: 'linear', label: 'Linear' },
{ val: 'ease-in', label: 'Entrada' },
{ val: 'ease-out', label: 'Saída' },
{ val: 'ease-in-out', label: 'Entrada e saída' },
]
.map((e) => renderMenuItem(`data-transition-ease="${e.val}"`, e.label, currentTransEase === e.val))
.join('')
);
}
function buildFontFamilyMenuHtml(currentKey, isDefault) {
const reset = renderMenuItem('data-font-family-reset="true"', FONT_FAMILY_DEFAULT_LABEL, isDefault);
const presets = FONT_FAMILY_PRESETS.map((p) =>
renderMenuItem(
`data-prop="fontFamily" data-val="${escapeHtml(p.value)}" data-tw-intent="${p.intent}"`,
p.label,
!isDefault && currentKey === p.key,
p.intent
)
).join('');
return reset + presets;
}
const FLEX_ALIGNMENT_OPTIONS = {
normal: 'Padrão CSS',
'flex-start': 'Início',
center: 'Centro',
'flex-end': 'Fim',
};
const FLEX_DISTRIBUTION_OPTIONS = {
'space-between': 'Entre itens',
'space-around': 'Ao redor',
'space-evenly': 'Por igual',
};
const FLEX_CONTROL_OPTIONS = {
flexWrap: { nowrap: 'Sem quebra', wrap: 'Quebrar', 'wrap-reverse': 'Quebrar ao contrário' },
justifyContent: { ...FLEX_ALIGNMENT_OPTIONS, ...FLEX_DISTRIBUTION_OPTIONS },
alignItems: { ...FLEX_ALIGNMENT_OPTIONS, stretch: 'Esticar', baseline: 'Linha de base' },
alignContent: { ...FLEX_ALIGNMENT_OPTIONS, ...FLEX_DISTRIBUTION_OPTIONS, stretch: 'Esticar' },
};
const ADVANCED_FLEX_PROPERTIES = Object.keys(FLEX_CONTROL_OPTIONS);
function renderFlexSelect(prop, label, computedValue) {
const value = normalizeFlexAlignmentValue(prop, computedValue);
const options = Object.entries(FLEX_CONTROL_OPTIONS[prop]);
if (!options.some(([option]) => option === value)) {
options.unshift([value, value]);
}
return `<label class="ajeito-prop" title="${label}">
    <span class="ajeito-prop-caption">${label}</span>
    <select class="ajeito-field ajeito-field--native-select" id="ajeito-flex-${prop}" data-flex-property="${prop}">
      ${options.map(([option, text]) => `<option value="${escapeHtml(option)}"${option === value ? ' selected' : ''}>${escapeHtml(text)}</option>`).join('')}
    </select>
  </label>`;
}
function renderAdvancedFlexControls(computed) {
if (!computed) return '';
const wrap = computed.flexWrap || 'nowrap';
const crossAxis = computed.flexDirection.startsWith('column') ? 'colunas' : 'linhas';
return `<div class="ajeito-prop-grid">
    ${renderFlexSelect('flexWrap', 'Quebra', wrap)}
    ${renderFlexSelect('justifyContent', 'Eixo principal', computed.justifyContent || 'normal')}
    ${renderFlexSelect('alignItems', 'Eixo transversal', computed.alignItems || 'normal')}
    ${wrap !== 'nowrap' ? renderFlexSelect('alignContent', `Alinhar ${crossAxis}`, computed.alignContent || 'normal') : ''}
  </div>`;
}
function bindAdvancedFlexControls(b) {
for (const prop of ADVANCED_FLEX_PROPERTIES) {
const select = this.hudEl.querySelector(`[data-flex-property="${prop}"]`);
select?.addEventListener('change', () => {
if (!Object.hasOwn(FLEX_CONTROL_OPTIONS[prop], select.value)) return;
b.edit(prop, select.value);
if (b.isLive()) this.renderContent();
this.onUpdateOverlay();
});
}
}
const SCREEN_PRESETS = [
[
'mobile',
'Celular',
390
],
[
'tablet',
'Tablet',
768
],
[
'desktop',
'Desktop',
1440
]
];
const SCREEN_PREVIEW_ATTRIBUTE = 'data-ajeito-screen-preview';
const SCREEN_PREVIEW_ROUTE_ATTRIBUTE = 'data-ajeito-screen-preview-route';
const SCREEN_PREVIEW_DRAFT_ATTRIBUTE = 'data-ajeito-screen-preview-draft';
function viewportBreakpoint(width) {
return width >= 1536 ? '2xl' : width >= 1280 ? 'xl' : width >= 1024 ? 'lg' : width >= 768 ? 'md' : width >= 640 ? 'sm' : 'xs';
}
function isScreenPreviewFrame() {
return Boolean(window.frameElement?.hasAttribute(SCREEN_PREVIEW_ATTRIBUTE));
}
function screenPreviewDraftKey() {
const frame = window.frameElement;
if (!frame?.hasAttribute(SCREEN_PREVIEW_ATTRIBUTE) || frame.getAttribute(SCREEN_PREVIEW_ROUTE_ATTRIBUTE) !== window.location.pathname) {
return null;
}
return frame.getAttribute(SCREEN_PREVIEW_DRAFT_ATTRIBUTE);
}
class ScreenPreview {
script;
onOpen;
onClose;
onError;
shell = document.createElement('dialog');
frame = null;
timer = 0;
ready = false;
onCloseShortcut = (event)=>{
if (!this.frame || event.isComposing || event.key !== 'Escape' || !event.shiftKey || event.altKey || event.ctrlKey || event.metaKey) return;
event.preventDefault();
this.close();
};
constructor(layer, script, onOpen, onClose, onError) {
this.script = script;
this.onOpen = onOpen;
this.onClose = onClose;
this.onError = onError;
this.shell.className = 'ajeito-screen-preview';
this.shell.setAttribute('aria-label', 'Prévia responsiva da aplicação');
this.shell.innerHTML = `
      <div class="ajeito-screen-preview-controls" role="group" aria-label="Largura da tela">
        ${SCREEN_PRESETS.map(([id, label])=>`<button type="button" class="ajeito-btn" data-screen="${id}" aria-pressed="false">${label}</button>`).join('')}
        <span class="ajeito-badge ajeito-badge--mono" role="status"></span>
        <button type="button" class="ajeito-btn" data-screen-close aria-keyshortcuts="Shift+Escape"
          title="Voltar à tela atual (Shift+Esc)">Voltar à tela atual</button>
      </div>
      <div class="ajeito-screen-preview-area"></div>`;
layer.append(this.shell);
for (const button of this.shell.querySelectorAll('[data-screen]')){
button.addEventListener('click', ()=>this.select(button.dataset.screen));
}
this.shell.querySelector('[data-screen-close]')?.addEventListener('click', ()=>this.close());
this.shell.addEventListener('cancel', (event)=>{
event.preventDefault();
this.close();
});
this.shell.addEventListener('keydown', this.onCloseShortcut);
}
open() {
if (this.frame) return;
const draftKey = this.onOpen();
if (!draftKey) return;
this.shell.showModal();
this.ready = false;
const frame = document.createElement('iframe');
frame.className = 'ajeito-screen-preview-frame';
frame.title = 'Aplicação na largura selecionada';
frame.setAttribute(SCREEN_PREVIEW_ATTRIBUTE, '');
frame.setAttribute(SCREEN_PREVIEW_ROUTE_ATTRIBUTE, window.location.pathname);
frame.setAttribute(SCREEN_PREVIEW_DRAFT_ATTRIBUTE, draftKey);
frame.addEventListener('load', ()=>this.handleLoad(frame));
frame.src = window.location.href;
this.frame = frame;
this.select('mobile');
this.shell.querySelector('.ajeito-screen-preview-area')?.append(frame);
this.shell.querySelector('[data-screen="mobile"]')?.focus();
this.timer = window.setTimeout(()=>this.fail(), 12000);
}
select(preset) {
const entry = SCREEN_PRESETS.find(([id])=>id === preset);
if (!this.frame || !entry) return;
const [id, , width] = entry;
this.frame.style.width = `${width}px`;
const area = this.shell.querySelector('.ajeito-screen-preview-area');
for (const button of this.shell.querySelectorAll('[data-screen]')){
button.setAttribute('aria-pressed', String(button.dataset.screen === id));
}
const status = this.shell.querySelector('[role="status"]');
if (status) status.textContent = `${width} px · ${viewportBreakpoint(width)}`;
if (area) area.scrollLeft = Math.max(0, (width - area.clientWidth) / 2);
}
handleLoad(frame) {
if (frame !== this.frame) return;
const doc = frame.contentDocument;
if (!doc) {
this.fail();
return;
}
if (doc.URL === 'about:blank') return;
doc.defaultView?.addEventListener('keydown', this.onCloseShortcut, true);
const isCurrentDocument = ()=>frame === this.frame && frame.contentDocument === doc;
const mounted = ()=>{
if (!isCurrentDocument()) return;
this.ready = true;
window.clearTimeout(this.timer);
};
if (doc.getElementById('ajeito-root')) {
mounted();
return;
}
const src = this.script?.getAttribute('src');
if (!src) {
this.fail();
return;
}
const injected = doc.createElement('script');
injected.src = new URL(src, document.baseURI).href;
for (const attr of Array.from(this.script?.attributes || [])){
if (attr.name.startsWith('data-ajeito') || [
'type',
'crossorigin',
'integrity',
'referrerpolicy'
].includes(attr.name)) {
injected.setAttribute(attr.name, attr.value);
}
}
injected.onload = ()=>{
if (!isCurrentDocument()) return;
if (doc.getElementById('ajeito-root')) mounted();
else this.fail();
};
injected.onerror = ()=>{
if (isCurrentDocument()) this.fail();
};
doc.head.append(injected);
}
fail() {
if (!this.frame) return;
this.close();
this.onError('Esta página impediu a abertura da prévia responsiva.');
}
close() {
if (!this.frame) return;
window.clearTimeout(this.timer);
this.frame.contentDocument?.defaultView?.removeEventListener('keydown', this.onCloseShortcut, true);
this.frame.remove();
this.frame = null;
this.shell.close();
this.onClose(this.ready);
}
}
function buildHudViewModel(el, targets) {
const record = this.store.ensureRecord(el);
const primaryFrame = record.componentStack[0] || {
componentName: `<${record.tagName}>`,
atomicRole: 'atom',
fileName: null,
};
const activeTarget = record.behaviorContext.activeStateTarget || 'default';
this.hudEl.dataset.scope = record.targetScope;
const bgStyle = this.store.getEffectiveStyle(el, 'backgroundColor', activeTarget);
const fgStyle = this.store.getEffectiveStyle(el, 'color', activeTarget);
const weightStyle = this.store.getEffectiveStyle(el, 'fontWeight', activeTarget);
const familyStyle = this.store.getEffectiveStyle(el, 'fontFamily', activeTarget);
const sizeStyle = this.store.getEffectiveStyle(el, 'fontSize', activeTarget);
const borderWidthStyle = this.store.getEffectiveStyle(el, 'borderWidth', activeTarget);
const borderColorStyle = this.store.getEffectiveStyle(el, 'borderColor', activeTarget);
const radiusStyle = this.store.getEffectiveStyle(el, 'borderRadius', activeTarget);
const paddingStyle = this.store.getEffectiveStyle(el, 'paddingTop', activeTarget);
const gapStyle = this.store.getEffectiveStyle(el, 'gap', activeTarget);
const opacityStyle = this.store.getEffectiveStyle(el, 'opacity', activeTarget);
const cursorStyle = this.store.getEffectiveStyle(el, 'cursor', activeTarget);
const transPropStyle = this.store.getEffectiveStyle(el, 'transitionProperty', activeTarget);
const transDurStyle = this.store.getEffectiveStyle(el, 'transitionDuration', activeTarget);
const transEaseStyle = this.store.getEffectiveStyle(el, 'transitionTimingFunction', activeTarget);
const ownBgRgb = SessionStore.parseCssColorToRgb(bgStyle.value, true);
const bgIsInherited = !ownBgRgb;
const ownBgAlpha = SessionStore.parseCssColorToRgba(bgStyle.value)?.[3] ?? 1;
const ownBgIsTranslucent = Boolean(ownBgRgb) && ownBgAlpha < 1;
const compositedOwnBg = ownBgIsTranslucent ? SessionStore.compositeSolidBackground(el, bgStyle.value) : null;
const bgHex = compositedOwnBg
? SessionStore.rgbToHex(...compositedOwnBg)
: ownBgRgb
? SessionStore.rgbToHex(...ownBgRgb)
: SessionStore.resolveBackgroundSampling(el).primaryHex;
const bgOwnHex = ownBgRgb ? SessionStore.rgbToHex(...ownBgRgb) : bgHex;
const bgAlphaPct = ownBgIsTranslucent ? String(Math.round(ownBgAlpha * 1000) / 10) : '';
const bgSwatchCss =
ownBgRgb && ownBgIsTranslucent
? `rgba(${ownBgRgb[0]}, ${ownBgRgb[1]}, ${ownBgRgb[2]}, ${Math.round(ownBgAlpha * 1000) / 1000})`
: bgOwnHex;
const fgHex = SessionStore.rgbToHex(
...(SessionStore.parseCssColorToRgb(fgStyle.value) || [15, 23, 42])
);
const borderHex = SessionStore.rgbToHex(
...(SessionStore.parseCssColorToRgb(borderColorStyle.value, true) || [203, 213, 225])
);
const reopenMenuKey = this.openMenu ? this.openMenu.key : null;
this.fieldMenus.clear();
const bgToken = SessionStore.findTailwindToken(bgOwnHex, 'backgroundColor');
const fgToken = SessionStore.findTailwindToken(fgHex, 'color');
const borderToken = SessionStore.findTailwindToken(borderHex, 'borderColor');
const palette = SessionStore.getTailwindPalette();
const projectColors = SessionStore.getCustomTailwindFlatColors();
const projectEntries = Object.entries(projectColors);
const PROJECT_GROUP = '@projeto';
const isProjectGroup = this.selectedPaletteFamily === PROJECT_GROUP && projectEntries.length > 0;
const requestedFamily = this.selectedPaletteFamily || 'blue';
const currentFamily = isProjectGroup ? 'Projeto' : palette[requestedFamily] ? requestedFamily : 'blue';
const shadesObj = isProjectGroup ? {} : palette[currentFamily] || {};
const activePaletteHex = (
this.activePaletteTarget === 'bg' ? bgOwnHex : this.activePaletteTarget === 'fg' ? fgHex : borderHex
).toLowerCase();
const renderFamilyBtn = (id, label, dotColor, isActive) =>
`<button type="button" class="ajeito-palette-family-btn ${isActive ? 'ajeito-palette-family-btn--active' : ''}" data-palette-family="${id}" aria-pressed="${isActive ? 'true' : 'false'}" aria-label="${label}" title="${label}"><span class="ajeito-family-dot" style="--swatch:${dotColor};"></span></button>`;
const paletteFamiliesHtml =
Object.keys(palette)
.map((family) =>
renderFamilyBtn(family, family, palette[family]['500'] || '#3b82f6', !isProjectGroup && family === currentFamily)
)
.join('') +
(projectEntries.length > 0 ? renderFamilyBtn(PROJECT_GROUP, 'Projeto', projectEntries[0][1], isProjectGroup) : '');
const renderPaletteShade = (tokenName, hex) => {
const isCurrentVal = activePaletteHex === hex.toLowerCase();
const activeClass = isCurrentVal ? 'ajeito-palette-swatch-btn--active' : '';
return `<button type="button" class="ajeito-palette-swatch-btn ${activeClass}" data-palette-hex="${hex}" data-palette-token="${tokenName}" style="--swatch:${hex};" aria-label="${tokenName}" title="${tokenName} · ${hex.toUpperCase()}"></button>`;
};
const paletteShadesHtml =
(isProjectGroup
? projectEntries.map(([name, hex]) => renderPaletteShade(name, hex))
: Object.entries(shadesObj).map(([shade, hex]) => renderPaletteShade(`${currentFamily}-${shade}`, String(hex)))
).join('') +
renderPaletteShade('white', '#ffffff') +
renderPaletteShade('black', '#000000');
const contrast = SessionStore.computeElementContrast(el, fgHex, bgIsInherited ? undefined : bgHex);
const wcagPass = contrast.wcagLevel !== 'FAIL';
const wcagClass = wcagPass ? 'ajeito-wcag-badge--pass' : 'ajeito-wcag-badge--fail';
const canAutoFix = Boolean(contrast.canAutoFix && contrast.autoFixHex);
const contrastTypeIcon =
contrast.backgroundType === 'gradient'
? AjeitoIcons.palette(10)
: contrast.backgroundType === 'image'
? AjeitoIcons.image(10)
: '';
const contrastTooltip =
contrast.backgroundType && contrast.backgroundType !== 'solid'
? `Contraste WCAG 2.1 em ${contrast.backgroundType === 'gradient' ? 'gradiente' : 'imagem'}: mín. ${contrast.minContrastRatio}:1 (${contrast.worstBackgroundHex}), máx. ${contrast.maxContrastRatio}:1 em ${contrast.sampledBackgrounds?.length || 0} pontos`
: `Contraste WCAG 2.1: ${contrast.contrastRatio}:1 entre texto (${contrast.foregroundHex}) e fundo (${contrast.backgroundHex})${contrast.wcagLevel === 'AA-Large' ? ' · AA só para texto grande' : ''}`;
const currentPadding = Math.round(parseFloat(paddingStyle.value || '0'));
const currentRadius = Math.round(parseFloat(radiusStyle.value || '0'));
const currentGap = Math.round(parseFloat(gapStyle.value || '0')) || 0;
const currentFontSize = Math.round(parseFloat(sizeStyle.value || '16'));
const rawFontWeight = weightStyle.value ? weightStyle.value.toString().toLowerCase() : '400';
const currentFontWeight = rawFontWeight === 'normal' ? '400' : rawFontWeight === 'bold' ? '700' : rawFontWeight;
const currentFontFamily = String(familyStyle.value || '');
const fontFamilyIsDefault = familyStyle.isPreloaded !== false;
const currentFontFamilyKey = fontFamilyIsDefault ? null : classifyFontFamily(currentFontFamily);
const fontFamilyCustomValue = !fontFamilyIsDefault && !currentFontFamilyKey ? currentFontFamily : '';
const currentBorderWidth = Math.round(parseFloat(borderWidthStyle.value || '0'));
const currentOpacity = opacityStyle.value || '1';
const currentOpacityPct = Math.round((parseFloat(String(currentOpacity)) || 0) * 100);
const currentCursor = cursorStyle.value || 'default';
const currentTransProp = normalizeTransitionProp(transPropStyle.value || 'none');
const currentTransDurMs = durationToMs(transDurStyle.value || '200ms');
const currentTransEase = String(transEaseStyle.value || 'ease-in-out').split(',')[0].trim();
const computedLayout =
typeof window !== 'undefined' && typeof window.getComputedStyle === 'function' ? window.getComputedStyle(el) : null;
const isFlexLayout = Boolean(computedLayout && /flex/.test(computedLayout.display || ''));
const computedFlexLayout = isFlexLayout ? computedLayout : null;
const flexDir = isFlexLayout ? String(computedLayout?.flexDirection || 'row') : '';
const isRowDir = isFlexLayout && flexDir.startsWith('row');
const isColumnDir = isFlexLayout && flexDir.startsWith('column');
const isCentered =
isFlexLayout && computedLayout?.alignItems === 'center' && computedLayout?.justifyContent === 'center';
const winW = window.innerWidth;
const bpName = viewportBreakpoint(winW);
const renderInheritanceBadge = (isOverridden, revertKey) => {
if (activeTarget === 'default') {
return '';
}
if (isOverridden) {
return `<span class="ajeito-badge ajeito-badge--accent" title="Alterado em :${activeTarget}">Alterado</span><button type="button" class="ajeito-icon-btn ajeito-revert-btn" data-revert="${revertKey}" aria-label="Voltar ao valor base" title="Voltar ao valor base">${AjeitoIcons.rotateCcw(12)}</button>`;
}
return '<span class="ajeito-section-inherited" title="Herdado do estado Padrão">Herdado</span>';
};
const colorsStatusHtml =
renderInheritanceBadge(!bgStyle.isInherited || !fgStyle.isInherited, 'colors') +
`<button type="button" class="ajeito-icon-btn ajeito-autofix-hint" id="ajeito-action-autofix-contrast" aria-label="Corrigir contraste" title="Corrigir contraste para 4.5:1 (${contrast.autoFixHex || ''})"${canAutoFix ? '' : ' hidden'}>${AjeitoIcons.alertTriangle(12)}</button>`;
const typoStatusHtml = renderInheritanceBadge(!weightStyle.isInherited || !sizeStyle.isInherited || !familyStyle.isInherited, 'typography');
const borderStatusHtml = renderInheritanceBadge(!borderWidthStyle.isInherited || !borderColorStyle.isInherited || !radiusStyle.isInherited, 'borders');
const hasFlexOverrides = ADVANCED_FLEX_PROPERTIES.some((prop) => record.cascadeDiffs?.[activeTarget]?.[prop]?.isPreloaded === false);
const spacingStatusHtml = renderInheritanceBadge(!paddingStyle.isInherited || !gapStyle.isInherited || hasFlexOverrides, 'spacing');
const opacityStatusHtml = renderInheritanceBadge(!opacityStyle.isInherited || !cursorStyle.isInherited, 'opacity');
const transitionStatusHtml = renderInheritanceBadge(!transPropStyle.isInherited || !transDurStyle.isInherited || !transEaseStyle.isInherited, 'transitions');
const crumbSeparator = `<span class="ajeito-crumb-sep" aria-hidden="true">${AjeitoIcons.chevronRight(10)}</span>`;
const hierarchy = SelectionEngine.getElementHierarchy(el, 5);
const breadcrumbsHtml = hierarchy
.slice()
.reverse()
.map((ancestor) => {
const isCurrent = ancestor === el;
const tag = ancestor.tagName.toLowerCase();
const firstCls = ancestor.classList[0] ? `.${ancestor.classList[0]}` : '';
const name = `${tag}${firstCls}`;
const cls = isCurrent ? 'ajeito-crumb-pill ajeito-crumb-pill--current' : 'ajeito-crumb-pill';
return `<button type="button" class="${cls}" data-ancestor-idx="${hierarchy.indexOf(ancestor)}" title="Selecionar &lt;${tag}&gt;"${isCurrent ? ' aria-current="true"' : ''}>${escapeHtml(name)}</button>`;
})
.join(crumbSeparator);
const reactHierarchy = SelectionEngine.getReactComponentHierarchy(el, 5);
const hasReactHierarchy = reactHierarchy.length > 0;
const reactBreadcrumbsHtml = hasReactHierarchy
? reactHierarchy
.slice()
.reverse()
.map((item) => {
const isCurrent = item.domElement === el;
const cls = isCurrent
? 'ajeito-crumb-pill ajeito-crumb-pill--react ajeito-crumb-pill--current'
: 'ajeito-crumb-pill ajeito-crumb-pill--react';
const roleDot = `<span class="ajeito-role-dot ajeito-role-dot--${item.atomicRole}" aria-hidden="true"></span>`;
const fileInfo = item.fileName
? ` · ${item.fileName.split('/').pop()}${item.lineNumber ? `:${item.lineNumber}` : ''}`
: '';
return `<button type="button" class="${cls}" data-react-comp-idx="${reactHierarchy.indexOf(item)}" title="Selecionar &lt;${escapeHtml(item.componentName)}&gt;${escapeHtml(fileInfo)}"${isCurrent ? ' aria-current="true"' : ''}>${roleDot}&lt;${escapeHtml(item.componentName)}&gt;</button>`;
})
.join(crumbSeparator)
: '';
const hasFocusState =
record.behaviorContext.detectedStates.includes('focus') ||
record.behaviorContext.detectedStates.includes('focus-visible') ||
(record.cascadeDiffs && record.cascadeDiffs.focus && Object.keys(record.cascadeDiffs.focus).length > 0);
const detectedStates = record.behaviorContext.detectedStates || [];
const behavioralClasses = record.behaviorContext.behavioralClasses || [];
const hasStateDiffs = (st) => {
const branch = record.cascadeDiffs ? (record.cascadeDiffs)[st] : null;
return Boolean(branch && Object.keys(branch).length > 0);
};
const stateExists = {
hover:
detectedStates.includes('hover') ||
behavioralClasses.some((c) => c.startsWith('hover:') || c.startsWith('group-hover:')) ||
hasStateDiffs('hover'),
focus: Boolean(hasFocusState),
disabled:
detectedStates.includes('disabled') ||
behavioralClasses.some((c) => c.startsWith('disabled:')) ||
hasStateDiffs('disabled'),
open:
detectedStates.some((s) => s === 'data-state=open' || s === 'data-open' || s === 'aria-expanded=true' || s === 'active') ||
behavioralClasses.some((c) => c.startsWith('active:') || c.startsWith('open:') || c.startsWith('data-[state=open]:')) ||
hasStateDiffs('open'),
};
const stateDot = (st) => (stateExists[st] ? '<span class="ajeito-state-dot" aria-hidden="true"></span>' : '');
const stateTitle = (base, st) => (stateExists[st] ? `${base} · já definido` : base);
const statePressed = (st) => (activeTarget === st ? 'true' : 'false');
const impactNotes = record.behaviorContext.cssImpactNotes || [];
const compiledTailwindClasses = [];
if (record.cascadeDiffs) {
for (const [st, branch] of Object.entries(record.cascadeDiffs)) {
if (!branch) continue;
for (const diff of Object.values(branch)) {
if (diff?.tailwindIntent && !diff.isPreloaded) {
compiledTailwindClasses.push(diff.tailwindIntent);
}
}
}
}
if (record.geometryDiff?.nudgeOffset?.suggestedCss) {
const nudgeCls = record.geometryDiff.nudgeOffset.suggestedCss;
if (!compiledTailwindClasses.includes(nudgeCls)) {
compiledTailwindClasses.push(nudgeCls);
}
}
const cssModInfo = detectCssModuleClass(record.originalClasses, primaryFrame.componentName, record.tagName);
const cssModFileName = resolveCssModuleFileName(record.originalClasses, primaryFrame.fileName, primaryFrame.componentName);
const cssRuleResult = generateCssModuleRule(record, cssModInfo.className);
const jsxDiffResult = generateJsxDiffSnippet(record, primaryFrame, this.devModeFormat, el);
const cssModHtml = cssRuleResult.diffLines
.map((line) => {
if (line.startsWith('- ')) {
return `<div class="ajeito-diff-line ajeito-diff-line--del">${escapeHtml(line)}</div>`;
}
if (line.startsWith('+ ')) {
return `<div class="ajeito-diff-line ajeito-diff-line--add">${escapeHtml(line)}</div>`;
}
if (line.trimStart().startsWith('/*')) {
return `<div class="ajeito-diff-line ajeito-diff-line--hint">${escapeHtml(line)}</div>`;
}
return `<div class="ajeito-diff-line ajeito-diff-line--ctx">${escapeHtml(line)}</div>`;
})
.join('');
const propsCount = primaryFrame.props ? Object.keys(primaryFrame.props).length : 0;
const frameLine = 'lineNumber' in primaryFrame && primaryFrame.lineNumber ? `:${primaryFrame.lineNumber}` : '';
const fileTooltip = primaryFrame.fileName ? `${primaryFrame.fileName}${frameLine}` : `<${record.tagName}>`;
const roleKey = String(primaryFrame.atomicRole || 'atom');
const roleLabel = ROLE_LABELS[roleKey] || roleKey;
registerFieldMenuPresets.call(this, {
currentGap,
currentPadding,
currentFontWeight,
currentFontFamilyKey,
fontFamilyIsDefault,
currentFontSize,
currentBorderWidth,
currentRadius,
currentOpacity,
currentCursor,
currentTransProp,
currentTransDurMs,
currentTransEase,
});
const fontWeightLabel = FONT_WEIGHT_LABELS[currentFontWeight] || currentFontWeight;
const familyLabel = fontFamilyLabel(currentFontFamily, !fontFamilyIsDefault);
const cursorLabel = CURSOR_LABELS[currentCursor] || currentCursor;
const transPropLabel = TRANSITION_PROP_LABELS[currentTransProp] || currentTransProp;
const transDurLabel = currentTransDurMs === null ? '—' : `${currentTransDurMs} ms`;
const transEaseLabel = TRANSITION_EASE_LABELS[currentTransEase] || currentTransEase;
const scopeIcon =
record.targetScope === 'design-system-and-docs'
? AjeitoIcons.bookOpen(10)
: record.targetScope === 'component-definition'
? AjeitoIcons.component(10)
: AjeitoIcons.mapPin(10);
return {
el, targets, record, primaryFrame, activeTarget, bgIsInherited, bgOwnHex, bgAlphaPct, bgSwatchCss, fgHex,
borderHex, reopenMenuKey, bgToken, fgToken, borderToken, currentFamily, paletteFamiliesHtml,
paletteShadesHtml, contrast, wcagClass, canAutoFix, contrastTypeIcon, contrastTooltip, currentPadding,
currentRadius, currentGap, currentFontSize, currentBorderWidth, currentOpacityPct, isRowDir,
isColumnDir, isCentered, computedFlexLayout, winW, bpName, colorsStatusHtml, typoStatusHtml, borderStatusHtml,
spacingStatusHtml, opacityStatusHtml, transitionStatusHtml, breadcrumbsHtml, hasReactHierarchy,
reactBreadcrumbsHtml, hasFocusState, stateDot, stateTitle, statePressed, impactNotes,
compiledTailwindClasses, cssModFileName, jsxDiffResult, cssModHtml, propsCount, frameLine, fileTooltip,
roleKey, roleLabel, fontWeightLabel, familyLabel, fontFamilyCustomValue, cursorLabel, transPropLabel, transDurLabel, transEaseLabel,
scopeIcon,
};
}
function renderHudCodeTab(v) {
const {
record, primaryFrame, compiledTailwindClasses, cssModFileName, jsxDiffResult, cssModHtml, propsCount,
frameLine,
} = v;
return `
      <!-- ================= ABA CÓDIGO ================= -->
      <div class="ajeito-devmode-container">
        <div class="ajeito-devmode-tabs" role="group" aria-label="Formato">
          <button type="button" class="ajeito-devmode-tab-btn ${this.devModeFormat === 'tailwind' ? 'ajeito-devmode-tab-btn--active' : ''}" aria-pressed="${this.devModeFormat === 'tailwind' ? 'true' : 'false'}" data-dev-format="tailwind">Tailwind</button>
          <button type="button" class="ajeito-devmode-tab-btn ${this.devModeFormat === 'css-modules' ? 'ajeito-devmode-tab-btn--active' : ''}" aria-pressed="${this.devModeFormat === 'css-modules' ? 'true' : 'false'}" data-dev-format="css-modules">CSS Modules</button>
        </div>

        <!-- Diff do JSX ao vivo -->
        <div class="ajeito-code-block">
          <div class="ajeito-code-block-header">
            <span class="ajeito-code-block-title">Diff do JSX <span class="ajeito-live-badge" title="Atualiza a cada alteração"><span class="ajeito-live-dot" aria-hidden="true"></span>ao vivo</span></span>
            <button type="button" class="ajeito-icon-btn ajeito-copy-btn" id="ajeito-copy-jsx" aria-label="Copiar JSX" title="Copiar JSX">${AjeitoIcons.copy(12)}</button>
          </div>
          <div class="ajeito-code-snippet ajeito-diff-container" id="ajeito-jsx-diff-preview">
            ${jsxDiffResult.formattedHtml}
          </div>
        </div>

        ${
this.devModeFormat === 'tailwind'
? `
        <div class="ajeito-code-block">
          <div class="ajeito-code-block-header">
            <span class="ajeito-code-block-title">Classes Tailwind</span>
            <button type="button" class="ajeito-icon-btn ajeito-copy-btn" id="ajeito-copy-tw" aria-label="Copiar classes" title="Copiar classes">${AjeitoIcons.copy(12)}</button>
          </div>
          <div class="ajeito-code-snippet${compiledTailwindClasses.length > 0 ? '' : ' ajeito-code-snippet--empty'}" id="ajeito-tw-classes-preview">${compiledTailwindClasses.length > 0 ? escapeHtml(compiledTailwindClasses.join(' ')) : '/* Nenhuma classe alterada */'}</div>
        </div>
        `
: `
        <div class="ajeito-code-block">
          <div class="ajeito-code-block-header">
            <span class="ajeito-code-block-title">Regra CSS Module <code class="ajeito-code-block-sub" title="${escapeHtml(cssModFileName)}">${escapeHtml(cssModFileName)}</code></span>
            <button type="button" class="ajeito-icon-btn ajeito-copy-btn" id="ajeito-copy-cssmodule" aria-label="Copiar CSS" title="Copiar CSS">${AjeitoIcons.copy(12)}</button>
          </div>
          <div class="ajeito-code-snippet ajeito-diff-container" id="ajeito-cssmodule-preview">
            ${cssModHtml}
          </div>
        </div>
        <!-- Compatibilidade com seletores Tailwind existentes -->
        <div id="ajeito-tw-classes-preview" hidden>${escapeHtml(compiledTailwindClasses.join(' '))}</div>
        <button type="button" id="ajeito-copy-tw" hidden tabindex="-1" aria-hidden="true"></button>
        `
}

        <div class="ajeito-code-block">
          <div class="ajeito-code-block-header">
            <span class="ajeito-code-block-title">Arquivo</span>
          </div>
          <div class="ajeito-code-snippet">
            ${
this.devModeFormat === 'css-modules'
? `${escapeHtml(primaryFrame.fileName || 'Component.tsx')} <span class="ajeito-code-arrow" aria-hidden="true">${AjeitoIcons.arrowRight(10)}</span> ${escapeHtml(cssModFileName)}`
: escapeHtml(primaryFrame.fileName ? `${primaryFrame.fileName}${frameLine}` : 'Layout / HTML estático')
}
          </div>
        </div>

        <div class="ajeito-code-block">
          <div class="ajeito-code-block-header">
            <span class="ajeito-code-block-title">Seletor</span>
          </div>
          <div class="ajeito-code-snippet ajeito-code-snippet--muted">${escapeHtml(record.selectorPath || '')}</div>
        </div>

        <div class="ajeito-code-block">
          <div class="ajeito-code-block-header">
            <span class="ajeito-code-block-title">Ambiente & Renderização</span>
          </div>
          <div class="ajeito-code-snippet ajeito-code-env">
            <span class="ajeito-code-env-kind">${primaryFrame.isServerComponent ? `${AjeitoIcons.zap(12)} Server Component (RSC)` : `${AjeitoIcons.mousePointer(12)} Client Component`}</span>
            ${primaryFrame.rscReason ? `<span class="ajeito-code-env-reason">Origem: ${escapeHtml(primaryFrame.rscReason)}</span>` : ''}
          </div>
        </div>

        <div class="ajeito-code-block">
          <div class="ajeito-code-block-header">
            <span class="ajeito-code-block-title">Props do Componente <span class="ajeito-code-block-count">${propsCount}</span></span>
            ${propsCount > 0 ? `<button type="button" class="ajeito-icon-btn ajeito-copy-btn" id="ajeito-copy-props" aria-label="Copiar props" title="Copiar props (JSON)">${AjeitoIcons.copy(12)}</button>` : ''}
          </div>
          <div class="ajeito-code-snippet ajeito-code-snippet--scroll${propsCount > 0 ? '' : ' ajeito-code-snippet--empty'}" id="ajeito-props-snippet">${propsCount > 0 ? escapeHtml(JSON.stringify(primaryFrame.props, null, 2)) : '/* Nenhuma prop capturada */'}</div>
        </div>

        ${
record.layoutAction
? `
        <div class="ajeito-code-block">
          <div class="ajeito-code-block-header">
            <span class="ajeito-code-block-title">Reordenação <span class="ajeito-code-block-count">${record.layoutAction.isMapList ? '.map()' : 'posição no pai'}</span></span>
          </div>
          <div class="ajeito-code-snippet">${
record.layoutAction.isMapList
? escapeHtml(`// Item #${record.layoutAction.previousIndex + 1} → #${record.layoutAction.newIndex + 1} no array do .map()${record.layoutAction.itemKey ? ` (key: "${record.layoutAction.itemKey}")` : ''}`)
: escapeHtml(`// Nó JSX: posição #${record.layoutAction.previousIndex + 1} → #${record.layoutAction.newIndex + 1}`)
}</div>
        </div>
        `
: ''
}
      </div>
      `;
}
function isGrid(display) {
return display === 'grid' || display === 'inline-grid';
}
function readGridTracks(el, axis) {
const css = getComputedStyle(el);
if (!isGrid(css.display) || !css.writingMode.startsWith('horizontal')) return null;
const horizontal = axis === 'column';
const reversed = horizontal && css.direction === 'rtl';
const template = horizontal ? css.gridTemplateColumns : css.gridTemplateRows;
const tokens = template.match(/\[[^\]]*\]|[^\s]+/g) || [];
const slots = [];
const sizes = [];
for (const [index, token] of tokens.entries()){
if (token.startsWith('[')) continue;
if (!/^\d+(?:\.\d+)?px$/.test(token)) return null;
slots.push(index);
sizes.push(parseFloat(token));
}
if (!sizes.length || sizes.length > 120) return null;
const rect = el.getBoundingClientRect();
const a = parseFloat(horizontal ? css.paddingLeft : css.paddingTop) || 0;
const b = parseFloat(horizontal ? css.paddingRight : css.paddingBottom) || 0;
const border = horizontal ? el.clientLeft : el.clientTop;
const content = (horizontal ? el.clientWidth : el.clientHeight) - a - b;
const initialGap = horizontal ? css.columnGap : css.rowGap;
const gap = (parseFloat(initialGap) || 0) * (initialGap.endsWith('%') ? content / 100 : 1);
const alignment = (horizontal ? css.justifyContent : css.alignContent).replace(/^(safe|unsafe) /, '');
const space = Math.max(0, content - sizes.reduce((sum, size)=>sum + size, 0) - gap * (sizes.length - 1));
const extra = alignment === 'space-between' && sizes.length > 1 ? space / (sizes.length - 1) : alignment === 'space-evenly' ? space / (sizes.length + 1) : alignment === 'space-around' ? space / sizes.length : 0;
const alignEnd = [
'end',
'flex-end'
].includes(alignment) || (reversed ? alignment === 'left' : alignment === 'right');
const offset = alignEnd ? space : alignment === 'center' ? space / 2 : alignment === 'space-evenly' ? extra : alignment === 'space-around' ? extra / 2 : 0;
const leadingEdge = (horizontal ? rect.left - el.scrollLeft : rect.top - el.scrollTop) + border;
let cursor = reversed ? leadingEdge + el.clientWidth - b - offset : leadingEdge + a + offset;
const tracks = sizes.map((size)=>{
const start = reversed ? cursor - size : cursor;
cursor += (reversed ? -1 : 1) * (size + gap + extra);
return {
start,
end: start + size,
size
};
});
const prop = horizontal ? [
'gridColumnStart',
'gridColumnEnd'
] : [
'gridRowStart',
'gridRowEnd'
];
const explicitOffset = Array.from(el.children).some((child)=>{
const style = getComputedStyle(child);
return prop.some((key)=>/^-\d+$/.test(style[key]));
}) ? -1 : 0;
return {
tracks,
tokens,
slots,
reversed,
explicitOffset
};
}
function gridDrop(el, anchorX, anchorY, x, y) {
const parent = el.parentElement;
if (!parent) return null;
const parentRect = parent.getBoundingClientRect();
if (x < parentRect.left || x > parentRect.right || y < parentRect.top || y > parentRect.bottom) return null;
const rect = el.getBoundingClientRect();
const css = getComputedStyle(el);
const axes = [
'column',
'row'
].map((axis)=>{
const geometry = readGridTracks(parent, axis);
if (!geometry || geometry.explicitOffset < 0) return null;
const { tracks } = geometry;
const col = axis === 'column';
const position = col ? x : y;
const first = col ? rect.left : rect.top;
const last = col ? rect.right : rect.bottom;
const start = col ? css.gridColumnStart : css.gridRowStart;
const end = col ? css.gridColumnEnd : css.gridRowEnd;
const measured = tracks.map((track, index)=>({
track,
index
})).filter(({ track })=>track.end > first + 0.5 && track.start < last - 0.5);
const explicitSpan = Number(/^span (\d+)$/.exec(start)?.[1] || /^span (\d+)$/.exec(end)?.[1]) || (/^\d+$/.test(start) && /^\d+$/.test(end) ? Number(end) - Number(start) : 0);
const span = Math.min(tracks.length, Math.max(1, explicitSpan || measured.length));
const closest = (point)=>tracks.reduce((best, track, index)=>{
const distance = (t)=>Math.max(t.start - point, 0, point - t.end);
return distance(track) < distance(tracks[best]) ? index : best;
}, 0);
const original = /^\d+$/.test(start) ? Number(start) - 1 : measured[0]?.index ?? closest(col ? anchorX : anchorY);
const index = Math.max(0, Math.min(tracks.length - span, original + closest(position) - closest(col ? anchorX : anchorY)));
const box = tracks.slice(index, index + span);
return {
value: `${index + 1} / span ${span}`,
changed: index !== original,
start: Math.min(...box.map((track)=>track.start)),
end: Math.max(...box.map((track)=>track.end))
};
});
const [col, row] = axes;
if (!col || !row || !col.changed && !row.changed) return null;
return {
col,
row
};
}
class GridTrackEditor {
store;
refresh;
lines = document.createElement('div');
target = null;
placementParent = null;
cancel = null;
frame = 0;
layoutKey = '';
observer = new ResizeObserver(()=>this.schedule());
constructor(overlay, store, refresh) {
this.store = store;
this.refresh = refresh;
this.lines.className = 'ajeito-grid-lines';
overlay.append(this.lines);
window.addEventListener('resize', ()=>this.schedule());
window.addEventListener('scroll', ()=>this.schedule(), true);
store.onChange(()=>this.schedule());
}
isOpen(el) {
return this.target === el;
}
editsItemsIn(el) {
return Boolean(el && this.placementParent === el);
}
setItemPlacement(el) {
this.placementParent = el;
}
keepForSelection(el) {
if (this.target !== el) this.show(null);
if (el !== this.placementParent && el?.parentElement !== this.placementParent) this.setItemPlacement(null);
}
show(el) {
if (this.target === el) return;
this.cancelDrag();
this.observer.disconnect();
this.target = el;
this.layoutKey = '';
if (el) this.observer.observe(el);
if (el) this.setItemPlacement(el);
this.draw();
}
cancelDrag() {
if (!this.cancel) return false;
this.cancel();
return true;
}
schedule() {
if (!this.target || this.frame) return;
this.frame = requestAnimationFrame(()=>{
this.frame = 0;
if (!this.cancel) this.draw();
});
}
draw() {
const el = this.target;
if (!el?.isConnected) {
this.lines.replaceChildren();
this.layoutKey = '';
return;
}
const rect = el.getBoundingClientRect();
const axes = [
'column',
'row'
].map((axis)=>({
axis,
geometry: readGridTracks(el, axis)
}));
const key = JSON.stringify([
rect.left,
rect.top,
rect.width,
rect.height,
axes
]);
if (key === this.layoutKey) return;
this.layoutKey = key;
const focused = this.lines.querySelector(':focus')?.dataset.gridLine;
this.lines.replaceChildren();
for (const { axis, geometry } of axes){
if (!geometry || geometry.explicitOffset < 0) continue;
const col = axis === 'column';
const position = (index)=>geometry.reversed ? (geometry.tracks[index].start + geometry.tracks[index + 1].end) / 2 : (geometry.tracks[index].end + geometry.tracks[index + 1].start) / 2;
for(let index = 0; index < geometry.tracks.length - 1; index++){
const line = document.createElement('button');
line.type = 'button';
line.className = `ajeito-grid-line ajeito-grid-line--${axis}`;
line.dataset.gridLine = `${axis}-${index + 1}`;
line.setAttribute('aria-label', `Divisão ${index + 1} de ${col ? 'colunas' : 'linhas'}`);
line.title = `${line.getAttribute('aria-label')} · arraste ou use as setas`;
const origin = position(index);
const move = (value)=>{
line.style[col ? 'left' : 'top'] = `${value}px`;
};
Object.assign(line.style, col ? {
top: `${rect.top}px`,
height: `${rect.height}px`
} : {
left: `${rect.left}px`,
width: `${rect.width}px`
});
move(origin);
const clamp = (delta)=>Math.max(-geometry.tracks[index].size, Math.min(geometry.tracks[index + 1].size, delta));
const commit = (delta)=>{
if (!delta || !el.isConnected) return;
const tokens = [
...geometry.tokens
];
const size = (value)=>`${Math.round(value * 100) / 100}px`;
tokens[geometry.slots[index]] = size(geometry.tracks[index].size + delta);
tokens[geometry.slots[index + 1]] = size(geometry.tracks[index + 1].size - delta);
this.store.recordStyleChange(el, col ? 'gridTemplateColumns' : 'gridTemplateRows', tokens.join(' '), {
stateTarget: 'default',
exactValueRequested: true
});
this.refresh();
};
const direction = geometry.reversed ? -1 : 1;
line.addEventListener('pointerdown', (event)=>{
if (event.button !== 0 || !event.isPrimary) return;
event.preventDefault();
line.focus();
this.cancelDrag();
const pointer = col ? event.clientX : event.clientY;
const delta = (next)=>clamp(Math.round(((col ? next.clientX : next.clientY) - pointer) * direction));
const stop = listenForDrag(event.pointerId, (next)=>move(origin + direction * delta(next)), (end)=>{
this.cancel = null;
move(origin);
if (end) commit(delta(end));
this.schedule();
});
this.cancel = ()=>{
stop();
this.cancel = null;
move(origin);
};
});
line.addEventListener('keydown', (event)=>{
const step = (col ? [
'ArrowLeft',
'ArrowRight'
] : [
'ArrowUp',
'ArrowDown'
]).indexOf(event.key);
if (step < 0) return;
event.preventDefault();
commit(clamp((step ? 1 : -1) * direction * (event.shiftKey ? 10 : 1)));
});
this.lines.append(line);
if (line.dataset.gridLine === focused) line.focus({
preventScroll: true
});
}
}
}
}
const gridFields = [
{ key: 'gridTemplateColumns', css: 'grid-template-columns', label: 'Colunas do container', placeholder: 'repeat(3, minmax(0, 1fr))' },
{ key: 'gridTemplateRows', css: 'grid-template-rows', label: 'Linhas do container', placeholder: 'auto 1fr' },
{ key: 'gridColumn', css: 'grid-column', label: 'Posição em colunas', placeholder: '2 / span 2' },
{ key: 'gridRow', css: 'grid-row', label: 'Posição em linhas', placeholder: '1 / 3' },
];
function renderGridSection(view) {
const element = view.el;
const container = isGrid(this.store.getEffectiveStyle(element, 'display', view.activeTarget).value);
const item = Boolean(element.parentElement && isGrid(window.getComputedStyle(element.parentElement).display));
const fields = gridFields.filter((field) => field.key.startsWith('gridTemplate') ? container : item);
if (!fields.length) return '';
const html = fields.map((field) => {
const diff = view.record.cascadeDiffs?.[view.activeTarget]?.[field.key];
const effective = this.store.getEffectiveStyle(element, field.key, view.activeTarget);
const baseDiff = view.record.cascadeDiffs?.default?.[field.key];
const value = diff || baseDiff ? effective.value : element.computedStyleMap?.().get(field.css)?.toString()
|| window.getComputedStyle(element).getPropertyValue(field.css);
const id = `ajeito-grid-${field.css}`;
return `<div class="ajeito-prop">
      <label class="ajeito-prop-caption" for="${id}">${field.label}</label>
      <input class="ajeito-field ajeito-field-input" id="${id}" data-ajeito-grid-field="${field.key}"
        type="text" value="${escapeHtml(value)}" placeholder="${field.placeholder}"
        autocomplete="off" spellcheck="false" aria-describedby="${id}-error">
      <span class="ajeito-prop-caption" id="${id}-error" role="status" hidden>Valor de Grid inválido.</span>
      ${diff && !diff.isPreloaded ? `<button class="ajeito-btn ajeito-btn--ghost" type="button" data-ajeito-grid-reset="${field.key}">Restaurar ${field.label.toLowerCase()}</button>` : ''}
    </div>`;
}).join('');
const toggle = container && view.activeTarget === 'default' && this.gridTrackEditor
? `<button type="button" class="ajeito-btn" id="ajeito-grid-visual" aria-pressed="${this.gridTrackEditor.isOpen(element)}">Editar divisões no canvas</button>` : '';
const placement = item && view.activeTarget === 'default' && this.gridTrackEditor
? `<button type="button" class="ajeito-btn" id="ajeito-grid-placement" aria-pressed="${this.gridTrackEditor.editsItemsIn(element.parentElement)}">Mover item entre células</button>` : '';
return this.renderAccordionSection('grid', 'Grid', '', toggle + placement + html);
}
function bindGridControls({ el, ctx, isLive, edit }) {
const toggle = this.hudEl.querySelector('#ajeito-grid-visual');
toggle?.addEventListener('click', () => {
if (!isLive() || !el.isConnected || !this.gridTrackEditor) return;
const open = !this.gridTrackEditor.isOpen(el);
this.gridTrackEditor.show(open ? el : null);
if (!open) this.gridTrackEditor.setItemPlacement(null);
toggle.setAttribute('aria-pressed', String(open));
});
const placement = this.hudEl.querySelector('#ajeito-grid-placement');
placement?.addEventListener('click', () => {
if (!isLive() || !el.parentElement || !this.gridTrackEditor) return;
const enabled = !this.gridTrackEditor.editsItemsIn(el.parentElement);
this.gridTrackEditor.setItemPlacement(enabled ? el.parentElement : null);
placement.setAttribute('aria-pressed', String(enabled));
});
for (const field of gridFields) {
const input = this.hudEl.querySelector(`[data-ajeito-grid-field="${field.key}"]`);
if (!input) continue;
const error = this.hudEl.querySelector(`#${input.id}-error`);
const validValue = () => {
const value = input.value.trim();
const valid = !/[;{}]/.test(value) && window.CSS.supports(field.css, value);
input.setAttribute('aria-invalid', String(!valid));
if (error) error.hidden = valid;
return valid ? value : null;
};
const commit = () => {
const value = validValue();
if (value === null || value === input.defaultValue.trim()) return;
edit(field.key, value, { exactValueRequested: true });
if (isLive()) this.renderContent();
this.onUpdateOverlay();
};
input.addEventListener('input', validValue);
input.addEventListener('change', commit);
input.addEventListener('keydown', (event) => {
if (event.key !== 'Enter' || event.isComposing) return;
event.preventDefault();
commit();
});
this.hudEl.querySelector(`[data-ajeito-grid-reset="${field.key}"]`)?.addEventListener('click', () => {
this.resetEditToOriginal(ctx, field.key);
if (isLive()) this.renderContent();
this.onUpdateOverlay();
});
}
}
const SELECTION_LAYOUT_ACTIONS = [
['left', 'Alinhar à esquerda'],
['center-x', 'Centralizar horizontalmente'],
['right', 'Alinhar à direita'],
['top', 'Alinhar ao topo'],
['center-y', 'Centralizar verticalmente'],
['bottom', 'Alinhar à base'],
['space-x', 'Distribuir horizontalmente'],
['space-y', 'Distribuir verticalmente'],
];
function splitTranslate(value) {
return value === 'none' ? [] : value.match(/(?:[^\s(]+\([^)]*\)|[^\s]+)+/g) || [];
}
function applySmartSelection(store, elements, action) {
const targets = elements.filter((el) => el.isConnected && el.getClientRects().length &&
!elements.some((other) => other !== el && other.contains(el)));
const spacing = action.startsWith('space-');
if (targets.length < (spacing ? 3 : 2)) return false;
const x = ['left', 'right', 'center-x', 'space-x'].includes(action);
const items = targets.map((el) => {
const rect = el.getBoundingClientRect();
const start = x ? rect.left : rect.top;
const end = x ? rect.right : rect.bottom;
return { el, start, end, size: end - start, translate: splitTranslate(getComputedStyle(el).translate) };
}).sort((a, b) => a.start - b.start);
const min = items[0].start;
const max = Math.max(...items.map((item) => item.end));
const trailing = items[items.length - 1].end;
const gap = (trailing - min - items.reduce((total, item) => total + item.size, 0)) / (items.length - 1);
let cursor = min;
store.batchLayoutEdit(() => {
for (const item of items) {
const next = spacing ? cursor
: action.startsWith('center') ? (min + max - item.size) / 2
: ['right', 'bottom'].includes(action) ? max - item.size : min;
cursor += item.size + gap;
const delta = Math.round((next - item.start) * 100) / 100;
if (!delta) continue;
const [tx = '0px', ty = '0px', tz] = item.translate;
const shift = (value) => value === '0px' ? `${delta}px` : `calc(${value} + ${delta}px)`;
store.recordStyleChange(item.el, 'translate', [x ? shift(tx) : tx, x ? ty : shift(ty), tz].filter(Boolean).join(' '), {
stateTarget: 'default', exactValueRequested: true,
});
}
});
return true;
}
const STRUCTURE_BUTTONS = [
['duplicate', 'Duplicar'],
['remove', 'Remover'],
['wrap', 'Envolver em container'],
['move', 'Mover para container…'],
];
const ELEMENT_TAGS = ['div', 'p', 'span', 'button'];
function renderLayoutActions(el) {
const targets = this.allSelectedElements.length ? this.allSelectedElements : [el];
const allEditable = targets.every(canEditStructure);
const siblings = allEditable && targets.every((node) => node.parentElement === el.parentElement);
const container = isStructureContainer(el);
const selection = targets.length >= 2 && allEditable ? this.renderAccordionSection('smart-selection', 'Smart Selection', '', `
    <div class="ajeito-layout-actions" role="group" aria-label="Alinhar e distribuir">
      ${SELECTION_LAYOUT_ACTIONS.map(([action, label]) => `<button type="button" class="ajeito-btn" data-ajeito-align="${action}"
        ${action.startsWith('space-') && targets.length < 3 ? 'disabled' : ''}>${label}</button>`).join('')}
    </div>`) : '';
const guide = container && targets.length === 1 && this.containerGuides ? this.renderAccordionSection('container-guides', 'Guias do container', '', (() => {
const value = this.containerGuides.get(el);
return `<form id="ajeito-container-guide-form">
      <div class="ajeito-prop-grid">
        ${([['columns', 'Colunas', 24, 1, 4], ['rows', 'Linhas', 24, 1, 1], ['gap', 'Intervalo (px)', 256, 0, 16]]).map(([key, label, max, min, fallback]) =>
`<label class="ajeito-prop"><span class="ajeito-prop-caption">${label}</span><input name="${key}" class="ajeito-field ajeito-field-input"
            type="number" required min="${min}" max="${max}" value="${value?.[key] ?? fallback}"></label>`).join('')}
      </div>
      <div class="ajeito-layout-actions"><button class="ajeito-btn" type="submit">${value ? 'Atualizar grade' : 'Adicionar grade'}</button>
        ${value ? '<button type="button" class="ajeito-btn" id="ajeito-remove-container-guide">Remover grade</button>' : ''}
      </div></form>`;
})()) : '';
if (!this.onStructureEdit) return selection + guide;
const structure = `
    <div class="ajeito-layout-actions">
      ${STRUCTURE_BUTTONS.filter(([action]) => siblings && (targets.length === 1 || action === 'wrap' || action === 'remove'))
.map(([action, label]) => `<button type="button" class="ajeito-btn" data-ajeito-structure-action="${action}">${label}</button>`).join('')}
    </div>
    ${container && targets.length === 1 ? `<form id="ajeito-insert-element">
      <div class="ajeito-prop-grid">
        <div class="ajeito-prop"><label class="ajeito-prop-caption" for="ajeito-insert-tag">Elemento</label>
          <select id="ajeito-insert-tag" name="tag" class="ajeito-field ajeito-field--native-select">
            ${['Container (div)', 'Parágrafo (p)', 'Texto inline (span)', 'Botão'].map((label, index) =>
`<option value="${ELEMENT_TAGS[index]}">${label}</option>`).join('')}
          </select></div>
        <label class="ajeito-prop"><span class="ajeito-prop-caption">Texto (opcional)</span>
          <input name="text" type="text" maxlength="500" class="ajeito-field ajeito-field-input"></label>
      </div>
      <button class="ajeito-btn" type="submit">Inserir no container</button>
    </form>` : ''}`;
return selection + guide + (siblings || container ? this.renderAccordionSection('structure', 'Estrutura', '', structure) : '');
}
function bindLayoutActions({ ctx, el, isLive, stateTargetNow }) {
if (stateTargetNow() !== 'default') return;
const submitGuide = this.hudEl.querySelector('#ajeito-container-guide-form');
submitGuide?.addEventListener('submit', (event) => {
event.preventDefault();
if (!isLive() || !el.isConnected) return;
const fields = new FormData(submitGuide);
this.containerGuides?.set(el, {
columns: Number(fields.get('columns')), rows: Number(fields.get('rows')), gap: Number(fields.get('gap')),
});
this.renderContent();
this.hudEl.querySelector('#ajeito-container-guide-form button[type="submit"]')?.focus();
});
this.hudEl.querySelector('#ajeito-remove-container-guide')?.addEventListener('click', () => {
if (!isLive()) return;
this.containerGuides?.set(el, null);
this.renderContent();
this.hudEl.querySelector('#ajeito-container-guide-form button[type="submit"]')?.focus();
});
for (const [action] of SELECTION_LAYOUT_ACTIONS) {
this.hudEl.querySelector(`[data-ajeito-align="${action}"]`)?.addEventListener('click', () => {
if (!isLive() || !applySmartSelection(this.store, ctx.targets, action)) return;
this.renderContent();
this.hudEl.querySelector(`[data-ajeito-align="${action}"]`)?.focus();
this.onUpdateOverlay();
});
}
for (const [type] of STRUCTURE_BUTTONS) {
this.hudEl.querySelector(`[data-ajeito-structure-action="${type}"]`)?.addEventListener('click', () => {
if (isLive()) this.onStructureEdit?.({ type, targets: ctx.targets });
});
}
const insert = this.hudEl.querySelector('#ajeito-insert-element');
insert?.addEventListener('submit', (event) => {
event.preventDefault();
if (!isLive()) return;
const fields = new FormData(insert);
const tag = ELEMENT_TAGS.find((value) => value === fields.get('tag'));
if (tag) this.onStructureEdit?.({ type: 'insert', parent: el, tag, text: String(fields.get('text') || '') });
});
}
const DIMENSIONS = ['width', 'height'];
const LIMITS = [
{ prop: 'minWidth', label: 'Largura mínima', initial: 'auto' },
{ prop: 'minHeight', label: 'Altura mínima', initial: 'auto' },
{ prop: 'maxWidth', label: 'Largura máxima', initial: 'none' },
{ prop: 'maxHeight', label: 'Altura máxima', initial: 'none' },
];
const MODES = [
{ key: 'original', label: 'Padrão do elemento' },
{ key: 'fixed', label: 'Fixo' },
{ key: 'hug', label: 'Ajustar ao conteúdo' },
{ key: 'fill', label: 'Preencher espaço' },
];
function flexMainDimension(el) {
if (!el.parentElement) return null;
const parent = window.getComputedStyle(el.parentElement);
const item = window.getComputedStyle(el);
if (!['flex', 'inline-flex'].includes(parent.display) || ['absolute', 'fixed'].includes(item.position)) return null;
const inlineIsWidth = !parent.writingMode || parent.writingMode.startsWith('horizontal');
return parent.flexDirection.startsWith('row') === inlineIsWidth ? 'width' : 'height';
}
function isFlexFill(hud, el) {
const record = hud.store.getRecordForElement(el);
const target = record?.behaviorContext?.activeStateTarget || 'default';
const basis = record?.cascadeDiffs?.[target]?.flexBasis;
const grow = record?.cascadeDiffs?.[target]?.flexGrow;
return Boolean(
((basis && !basis.isPreloaded) || (grow && !grow.isPreloaded)) &&
hud.store.getEffectiveStyle(el, 'flexGrow').value === '1' &&
hud.store.getEffectiveStyle(el, 'flexBasis').value === '0px'
);
}
function dimensionMode(hud, el, dimension) {
if (flexMainDimension(el) === dimension && isFlexFill(hud, el)) return 'fill';
const record = hud.store.getRecordForElement(el);
const target = record?.behaviorContext?.activeStateTarget || 'default';
const stateDiff = record?.cascadeDiffs?.[target]?.[dimension];
const diff = stateDiff || record?.cascadeDiffs?.default?.[dimension] || record?.styleDiff?.[dimension];
if (!diff || diff.isPreloaded) return 'original';
const style = hud.store.getEffectiveStyle(el, dimension);
const value = style.value;
if (value === 'fit-content') return 'hug';
if (value === 'stretch' || value === '100%') return 'fill';
const explicitFixed = stateDiff && target !== 'default'
? stateDiff.exactValueRequested && stateDiff.tailwindIntent?.endsWith(`-[${value}]`)
: record?.geometryDiff?.[dimension]?.responsiveGuard?.guardType === 'none';
if (explicitFixed && /^\d+(?:\.\d+)?px$/.test(value)) return 'fixed';
return 'original';
}
function fixedCssSize(el, dimension, borderBoxSize) {
const style = window.getComputedStyle(el);
if (style.boxSizing === 'border-box') return `${borderBoxSize}px`;
const edges = dimension === 'width' ? ['Left', 'Right'] : ['Top', 'Bottom'];
const offset = edges.reduce((total, edge) => total
+ (Number.parseFloat(style.getPropertyValue(`padding-${edge.toLowerCase()}`)) || 0)
+ (Number.parseFloat(style.getPropertyValue(`border-${edge.toLowerCase()}-width`)) || 0), 0);
return `${Number(Math.max(0, borderBoxSize - offset).toFixed(6))}px`;
}
function renderDimensionControls(el) {
const rect = el.getBoundingClientRect();
return `
    <div class="ajeito-prop-grid">${DIMENSIONS.map((dimension) => {
const label = dimension === 'width' ? 'Largura' : 'Altura';
const currentMode = dimensionMode(this, el, dimension);
return `<div class="ajeito-prop">
        <label class="ajeito-prop-caption" for="ajeito-dimension-mode-${dimension}">${label}</label>
        <select class="ajeito-field ajeito-field--native-select" id="ajeito-dimension-mode-${dimension}" data-dimension-mode="${dimension}">
          ${MODES.map(({key, label: name}) => `<option value="${key}"${currentMode === key ? ' selected' : ''}>${name}</option>`).join('')}
        </select>
        <input class="ajeito-field ajeito-field-input" id="ajeito-dimension-${dimension}" aria-label="${label} (px)" data-resize-dimension="${dimension}" type="number" min="0" step="any" value="${Math.round(rect[dimension])}">
      </div>`;
}).join('')}</div>
    <details id="ajeito-dimension-limits">
      <summary>Limites de tamanho</summary>
      <div class="ajeito-prop-grid">${LIMITS.map(({ prop, label, initial }) => {
const value = this.store.getEffectiveStyle(el, prop).value;
return `<label class="ajeito-prop">
          <span class="ajeito-prop-caption">${label}</span>
          <input class="ajeito-field ajeito-field-input" id="ajeito-dimension-${prop}" data-dimension-limit="${prop}" type="text" value="${escapeHtml(value === initial ? '' : value)}" placeholder="${initial === 'auto' ? 'Auto' : 'Sem limite'}">
        </label>`;
}).join('')}</div>
    </details>`;
}
function parseLimit(value, initial) {
const input = value.trim().toLowerCase();
if (!input || input === initial) return initial;
const parts = /^(\d+(?:\.\d+)?|\.\d+)(px|%|rem|em|ch|vw|vh|vmin|vmax)?$/.exec(input);
if (!parts || !Number.isFinite(Number(parts[1]))) return null;
return `${Number(parts[1])}${parts[2] || 'px'}`;
}
function bindDimensionControls(b) {
const { el, ctx, isLive } = b;
const primary = { ...ctx, targets: [el] };
const fixed = {
exactValueRequested: true,
responsiveGuard: { applied: false, guardType: 'none', breakpointSafe: false },
};
const edit = (prop, value, options, refresh = true) => {
this.applyEdit(primary, prop, value, options);
if (refresh && isLive()) this.renderContent();
this.onUpdateOverlay();
};
const leaveFlexFill = (dimension) => {
if (flexMainDimension(el) !== dimension || !isFlexFill(this, el)) return;
this.resetEditToOriginal(primary, 'flexGrow');
this.resetEditToOriginal(primary, 'flexBasis');
};
const refresh = () => {
if (isLive()) this.renderContent();
this.onUpdateOverlay();
};
for (const dimension of DIMENSIONS) {
const mode = this.hudEl.querySelector(`#ajeito-dimension-mode-${dimension}`);
const field = this.hudEl.querySelector(`#ajeito-dimension-${dimension}`);
if (!mode || !field) continue;
mode.addEventListener('change', () => {
if (!isEditableTarget(el)) return;
const cssSize = fixedCssSize(el, dimension, el.getBoundingClientRect()[dimension]);
this.store.batchLayoutEdit(() => {
if (mode.value !== 'fill') leaveFlexFill(dimension);
switch (mode.value) {
case 'fixed':
this.applyEdit(primary, dimension, cssSize, fixed);
break;
case 'hug':
this.applyEdit(primary, dimension, 'fit-content');
break;
case 'fill':
if (flexMainDimension(el) === dimension) {
const flexOptions = { actionType: 'style-changed', exactValueRequested: true };
this.applyEdit(primary, 'flexBasis', '0px', flexOptions);
this.applyEdit(primary, 'flexGrow', '1', flexOptions);
} else {
this.applyEdit(primary, dimension, window.CSS?.supports?.(dimension, 'stretch') ? 'stretch' : '100%');
}
break;
default:
this.resetEditToOriginal(primary, dimension);
}
});
if (mode.value === 'fixed') this.onUpdateOverlay();
else refresh();
});
bindDimensionCommit(field, () => {
if (!isLive() || field.value === field.defaultValue) return;
if (field.value === '' || !field.validity.valid) { field.value = field.defaultValue; return; }
if (mode.value === 'original') {
field.defaultValue = field.value;
this.onResizeDimension?.(el, dimension, field.valueAsNumber);
return;
}
const cssSize = fixedCssSize(el, dimension, field.valueAsNumber);
this.store.batchLayoutEdit(() => {
leaveFlexFill(dimension);
this.applyEdit(primary, dimension, cssSize, fixed);
});
refresh();
});
}
for (const { prop, initial } of LIMITS) {
const field = this.hudEl.querySelector(`#ajeito-dimension-${prop}`);
if (!field) continue;
bindDimensionCommit(field, () => {
if (field.value === field.defaultValue) return;
const value = parseLimit(field.value, initial);
if (value === null) { field.value = field.defaultValue; return; }
edit(prop, value, { actionType: 'style-changed', exactValueRequested: true });
});
}
}
function bindDimensionCommit(field, commit) {
field.addEventListener('change', commit);
field.addEventListener('keydown', (event) => {
if (event.key !== 'Enter' || event.isComposing) return;
event.preventDefault();
commit();
});
}
function renderLayoutSection(v) {
const { currentPadding, currentGap, isRowDir, isColumnDir, isCentered, spacingStatusHtml, computedFlexLayout } = v;
return this.renderAccordionSection(
'spacing',
'Layout',
spacingStatusHtml,
`
          ${this.activeElement ? renderDimensionControls.call(this, this.activeElement) : ''}
          <div class="ajeito-prop">
            <span class="ajeito-prop-caption">Direção</span>
            <div class="ajeito-prop-row">
              <div class="ajeito-segmented ajeito-segmented--icons" role="group" aria-label="Direção">
                <button type="button" class="ajeito-seg-btn ${isRowDir ? 'ajeito-seg-btn--active' : ''}" aria-pressed="${isRowDir ? 'true' : 'false'}" data-flex-dir="row" aria-label="Horizontal" title="Horizontal">${AjeitoIcons.arrowRight(14)}</button>
                <button type="button" class="ajeito-seg-btn ${isColumnDir ? 'ajeito-seg-btn--active' : ''}" aria-pressed="${isColumnDir ? 'true' : 'false'}" data-flex-dir="column" aria-label="Vertical" title="Vertical">${AjeitoIcons.arrowDown(14)}</button>
              </div>
              <button type="button" class="ajeito-icon-btn" data-flex-center="true" aria-pressed="${isCentered ? 'true' : 'false'}" aria-label="Centralizar" title="Centralizar">${AjeitoIcons.alignCenter(14)}</button>
            </div>
          </div>
          ${renderAdvancedFlexControls(computedFlexLayout)}
          <div class="ajeito-prop-grid">
            ${this.renderNumberField({ fieldId: 'ajeito-scrubber-gap', inputId: 'ajeito-input-gap', label: 'Gap', icon: AjeitoIcons.gap(12), value: currentGap, unit: 'px', menuKey: 'gap' })}
            ${this.renderNumberField({ fieldId: 'ajeito-scrubber-padding', inputId: 'ajeito-input-padding', label: 'Padding', icon: AjeitoIcons.padding(12), value: currentPadding, unit: 'px', menuKey: 'padding' })}
          </div>
          `
);
}
function renderColorsSection(v) {
const {
record, bgIsInherited, bgOwnHex, bgAlphaPct, bgSwatchCss, fgHex, bgToken, fgToken, currentFamily,
paletteFamiliesHtml, paletteShadesHtml, contrast, wcagClass, canAutoFix, contrastTypeIcon,
contrastTooltip, colorsStatusHtml, scopeIcon,
} = v;
return this.renderAccordionSection(
'colors',
'Cor',
colorsStatusHtml,
`
          <div class="ajeito-color-row">
            <span class="ajeito-prop-label">Fundo</span>
            <div class="ajeito-color-chip${bgIsInherited ? ' ajeito-color-chip--inherited' : ''}${bgToken ? ' ajeito-color-chip--token' : ''}" id="ajeito-chip-bg" data-bg-inherited="${bgIsInherited ? 'true' : 'false'}" role="button" tabindex="0" aria-label="Cor de fundo ${bgOwnHex.toUpperCase()}${bgAlphaPct ? ` com ${bgAlphaPct}% de opacidade` : ''}${bgIsInherited ? ' (herdada)' : ''}" title="${bgIsInherited ? `Herdado do container · ${bgToken ? `${bgToken.token} ` : ''}${bgOwnHex.toUpperCase()}` : `Fundo · ${bgToken ? `${bgToken.token}${bgAlphaPct ? `/${bgAlphaPct}` : ''} ` : ''}${bgOwnHex.toUpperCase()}${bgAlphaPct ? ` · ${bgAlphaPct}%` : ''}`}">
              <span class="ajeito-swatch-preview" style="--swatch:${bgSwatchCss};"></span>
              <span class="ajeito-swatch-hex">${bgOwnHex.toUpperCase()}</span>
              ${bgToken ? `<span class="ajeito-token-pill">${bgToken.token}${bgAlphaPct ? `/${bgAlphaPct}` : ''}</span>` : bgAlphaPct ? `<span class="ajeito-token-pill">${bgAlphaPct}%</span>` : ''}
              <input type="color" class="ajeito-color-input" id="ajeito-color-bg" value="${bgOwnHex}" list="ajeito-tailwind-palette" tabindex="-1" aria-hidden="true" />
            </div>
            ${
'EyeDropper' in window
? `<button type="button" class="ajeito-icon-btn" id="ajeito-eyedropper" aria-label="Conta-gotas" title="Capturar cor da tela">${AjeitoIcons.pipette(14)}</button>`
: ''
}
            <button type="button" class="ajeito-icon-btn" id="ajeito-btn-toggle-palette" aria-pressed="${this.isPaletteOpen ? 'true' : 'false'}" aria-controls="ajeito-palette-panel" aria-label="Paleta Tailwind" title="Paleta Tailwind">${AjeitoIcons.palette(14)}</button>
          </div>
          <div class="ajeito-color-row">
            <span class="ajeito-prop-label">Texto</span>
            <div class="ajeito-color-chip${fgToken ? ' ajeito-color-chip--token' : ''}" id="ajeito-chip-fg" role="button" tabindex="0" aria-label="Cor do texto ${fgHex.toUpperCase()}" title="Texto · ${fgToken ? `${fgToken.token} ` : ''}${fgHex.toUpperCase()}">
              <span class="ajeito-swatch-preview" style="--swatch:${fgHex};"></span>
              <span class="ajeito-swatch-hex">${fgHex.toUpperCase()}</span>
              ${fgToken ? `<span class="ajeito-token-pill">${fgToken.token}</span>` : ''}
              <input type="color" class="ajeito-color-input" id="ajeito-color-fg" value="${fgHex}" list="ajeito-tailwind-palette" tabindex="-1" aria-hidden="true" />
            </div>
            <span class="ajeito-wcag-badge ${wcagClass}" title="${escapeHtml(contrastTooltip)}">${contrastTypeIcon}${formatContrastBadgeText(contrast)}</span>
            <button type="button" class="ajeito-btn ajeito-btn--ghost ajeito-autofix-btn" id="ajeito-btn-autofix-color" title="Corrigir contraste para 4.5:1 (${contrast.autoFixHex || ''})"${canAutoFix ? '' : ' hidden'}>${AjeitoIcons.wand2(12)}Corrigir</button>
          </div>

          <!-- Painel da paleta oficial Tailwind -->
          <div class="ajeito-tailwind-palette-panel" id="ajeito-palette-panel"${this.isPaletteOpen ? '' : ' hidden'}>
            <div class="ajeito-palette-header">
              <div class="ajeito-palette-targets" role="group" aria-label="Aplicar cor em">
                <button type="button" class="ajeito-palette-target-btn ${this.activePaletteTarget === 'bg' ? 'ajeito-palette-target-btn--active' : ''}" aria-pressed="${this.activePaletteTarget === 'bg' ? 'true' : 'false'}" data-palette-target="bg">Fundo</button>
                <button type="button" class="ajeito-palette-target-btn ${this.activePaletteTarget === 'fg' ? 'ajeito-palette-target-btn--active' : ''}" aria-pressed="${this.activePaletteTarget === 'fg' ? 'true' : 'false'}" data-palette-target="fg">Texto</button>
                <button type="button" class="ajeito-palette-target-btn ${this.activePaletteTarget === 'border' ? 'ajeito-palette-target-btn--active' : ''}" aria-pressed="${this.activePaletteTarget === 'border' ? 'true' : 'false'}" data-palette-target="border">Borda</button>
              </div>
              <span class="ajeito-palette-scope-badge ${record.targetScope === 'design-system-and-docs' ? 'ajeito-palette-scope-badge--ds' : record.targetScope === 'instance-only' ? 'ajeito-palette-scope-badge--inst' : ''}" title="Escopo da cor: ${SCOPE_LABELS[record.targetScope] || record.targetScope}">${scopeIcon}${SCOPE_LABELS[record.targetScope] || record.targetScope}</span>
            </div>
            <div class="ajeito-palette-families-bar" role="group" aria-label="Família de cor">
              ${paletteFamiliesHtml}
            </div>
            <div class="ajeito-palette-shades-grid" role="group" aria-label="Tons de ${currentFamily}">
              ${paletteShadesHtml}
            </div>
          </div>
          `
);
}
function renderTypographySection(v) {
const { currentFontSize, typoStatusHtml, fontWeightLabel, familyLabel, fontFamilyCustomValue } = v;
return this.renderAccordionSection(
'typography',
'Texto',
typoStatusHtml,
`
          ${SelectionEngine.canEditText(this.activeElement) ? '<button type="button" class="ajeito-btn" id="ajeito-hud-edit-text">Editar texto</button>' : ''}
          <div class="ajeito-prop-grid">
            <div class="ajeito-prop ajeito-prop--wide">
              <span class="ajeito-prop-caption">Família</span>
              <button type="button" class="ajeito-field ajeito-field--select" data-field-menu="fontFamily" aria-haspopup="menu" aria-expanded="false" aria-label="Família: ${escapeHtml(familyLabel)}">
                <span class="ajeito-field-value">${escapeHtml(familyLabel)}</span>
                <span class="ajeito-field-chevron" aria-hidden="true">${AjeitoIcons.chevronDown(12)}</span>
              </button>
            </div>
            <div class="ajeito-prop ajeito-prop--wide">
              <label class="ajeito-prop-caption" for="ajeito-input-font-family">Valor personalizado</label>
              <div class="ajeito-field ajeito-field--text">
                <input type="text" class="ajeito-field-input ajeito-field-input--text" id="ajeito-input-font-family" value="${escapeHtml(fontFamilyCustomValue)}" placeholder="Inter, sans-serif" spellcheck="false" autocomplete="off" autocapitalize="off" maxlength="200" aria-describedby="ajeito-font-family-hint" aria-invalid="false" />
              </div>
              <span class="ajeito-field-hint" id="ajeito-font-family-hint" role="status" aria-live="polite" hidden></span>
            </div>
            ${this.renderSelectField('Peso', fontWeightLabel, 'fontWeight')}
            ${this.renderNumberField({ fieldId: 'ajeito-scrubber-font-size', inputId: 'ajeito-input-font-size', label: 'Tamanho', icon: AjeitoIcons.aLargeSmall(12), value: currentFontSize, unit: 'px', menuKey: 'fontSize' })}
          </div>
          `
);
}
function renderBordersSection(v) {
const { borderHex, borderToken, currentRadius, currentBorderWidth, borderStatusHtml } = v;
return this.renderAccordionSection(
'borders',
'Borda',
borderStatusHtml,
`
          <div class="ajeito-prop-grid">
            ${this.renderNumberField({ fieldId: 'ajeito-scrubber-border-width', inputId: 'ajeito-input-border-width', label: 'Espessura', icon: AjeitoIcons.square(12), value: currentBorderWidth, unit: 'px', menuKey: 'borderWidth' })}
            <div class="ajeito-prop">
              <span class="ajeito-prop-caption">Cor</span>
              <div class="ajeito-color-chip" id="ajeito-chip-border" role="button" tabindex="0" aria-label="Cor da borda ${borderHex.toUpperCase()}" title="Borda ${borderToken ? `· ${borderToken.token}` : borderHex.toUpperCase()}">
                <span class="ajeito-swatch-preview" style="--swatch:${borderHex};"></span>
                <span class="ajeito-swatch-hex">${borderHex.toUpperCase()}</span>
                <input type="color" class="ajeito-color-input" id="ajeito-color-border" value="${borderHex}" list="ajeito-tailwind-palette" tabindex="-1" aria-hidden="true" />
              </div>
            </div>
            ${this.renderNumberField({ fieldId: 'ajeito-scrubber-radius', inputId: 'ajeito-input-radius', label: 'Raio', icon: AjeitoIcons.radius(12), value: currentRadius, unit: 'px', menuKey: 'borderRadius' })}
          </div>
          `
);
}
function renderAppearanceSection(v) {
const { currentOpacityPct, opacityStatusHtml, cursorLabel } = v;
return this.renderAccordionSection(
'disabled',
'Aparência',
opacityStatusHtml,
`
          <div class="ajeito-prop-grid">
            ${this.renderNumberField({ fieldId: 'ajeito-field-opacity', inputId: 'ajeito-input-opacity', label: 'Opacidade', icon: AjeitoIcons.droplet(12), value: currentOpacityPct, unit: '%', menuKey: 'opacity', scrubbable: false })}
            ${this.renderSelectField('Cursor', cursorLabel, 'cursor')}
          </div>
          `
);
}
function renderTransitionSection(v) {
const { transitionStatusHtml, transPropLabel, transDurLabel, transEaseLabel } = v;
return this.renderAccordionSection(
'motion',
'Transição',
transitionStatusHtml,
`
          <div class="ajeito-prop-grid">
            ${this.renderSelectField('Propriedade', transPropLabel, 'transitionProperty')}
            ${this.renderSelectField('Duração', transDurLabel, 'transitionDuration')}
            ${this.renderSelectField('Curva', transEaseLabel, 'transitionEase')}
          </div>
          `
);
}
function renderHudContextSection(v) {
const {
record, activeTarget, winW, bpName, hasFocusState, stateDot, stateTitle, statePressed, impactNotes,
} = v;
const scope = resolveEffectiveScope(record);
const stateLabel = { default: 'Padrão', hover: 'Hover', focus: 'Foco', disabled: 'Desativado', open: 'Aberto', active: 'Ativo' }[activeTarget];
return `<!-- A. Contexto: onde aplicar, lista e estado da cascata -->
      <div class="ajeito-section ajeito-section--behaviors ajeito-hud-context">
        <details id="ajeito-hud-scope-details">
        <summary id="ajeito-hud-scope-summary">Onde aplicar · ${escapeHtml(scope.label)}</summary>
        <div class="ajeito-context-group">
          <div class="ajeito-segmented ajeito-hud-scope" role="group" aria-label="Onde aplicar">
            <button type="button" class="ajeito-seg-btn ${record.targetScope === 'instance-only' ? 'ajeito-seg-btn--active' : ''}" aria-pressed="${record.targetScope === 'instance-only' ? 'true' : 'false'}" data-scope="instance-only">Esta tela</button>
            <button type="button" class="ajeito-seg-btn ${record.targetScope === 'component-definition' ? 'ajeito-seg-btn--active' : ''}" aria-pressed="${record.targetScope === 'component-definition' ? 'true' : 'false'}" data-scope="component-definition" title="Altera o componente em todo o produto (inclui esta tela)">Componente</button>
            <button type="button" class="ajeito-seg-btn ${record.targetScope === 'design-system-and-docs' ? 'ajeito-seg-btn--active' : ''}" aria-pressed="${record.targetScope === 'design-system-and-docs' ? 'true' : 'false'}" data-scope="design-system-and-docs" title="Altera tokens, componente e esta tela, e atualiza o DESIGN.md">Design system</button>
          </div>
        </div>

        ${
record.targetScope === 'instance-only' && record.listContext.isLikelyListItem
? `
        <div class="ajeito-context-group">
          <span class="ajeito-context-label">Lista</span>
          <div class="ajeito-segmented ajeito-segmented--2" role="group" aria-label="Lista">
            <button type="button" class="ajeito-seg-btn ${record.listContext.listScope === 'all-items' ? 'ajeito-seg-btn--active' : ''}" aria-pressed="${record.listContext.listScope === 'all-items' ? 'true' : 'false'}" data-list-scope="all-items" title="Aplica nos ${record.listContext.siblingCount} itens da lista">Todos (${record.listContext.siblingCount})</button>
            <button type="button" class="ajeito-seg-btn ${record.listContext.listScope === 'single-item' ? 'ajeito-seg-btn--active' : ''}" aria-pressed="${record.listContext.listScope === 'single-item' ? 'true' : 'false'}" data-list-scope="single-item" title="Só o item #${record.listContext.itemIndex + 1}">Só este</button>
          </div>
        </div>
        `
: ''
}
        <p class="ajeito-scope-explanation">${scope.kind === 'component' ? 'Altera a definição do componente e pode afetar outras telas.' : scope.kind === 'design-system' ? 'Altera tokens compartilhados, o componente e a documentação do design system.' : 'Nesta tela, escolha quais itens recebem a alteração.'}</p>
        </details>

        <details id="ajeito-hud-state-details">
        <summary id="ajeito-hud-state-summary">Estado · ${escapeHtml(stateLabel)}</summary>
        <div class="ajeito-context-group">
          <div class="ajeito-context-label-row">
            <span class="ajeito-badge ajeito-badge--mono ajeito-bp-chip" title="Breakpoint ativo">${bpName} · ${winW}</span>
          </div>
          <div class="ajeito-segmented ajeito-segmented--states ajeito-behavior-chips" role="group" aria-label="Estado">
            <button type="button" class="ajeito-seg-btn ${activeTarget === 'default' ? 'ajeito-seg-btn--active' : ''}" aria-pressed="${statePressed('default')}" data-state-target="default" title="Estilo base">Padrão</button>
            <button type="button" class="ajeito-seg-btn ${activeTarget === 'hover' ? 'ajeito-seg-btn--active' : ''}" aria-pressed="${statePressed('hover')}" data-state-target="hover" title="${stateTitle('Variante hover:', 'hover')}">Hover${stateDot('hover')}</button>
            <button type="button" class="ajeito-seg-btn ${activeTarget === 'focus' ? 'ajeito-seg-btn--active' : ''}" aria-pressed="${statePressed('focus')}" data-state-target="focus" title="${stateTitle('Variante focus: / focus-visible:', 'focus')}">Foco${stateDot('focus')}</button>
            <button type="button" class="ajeito-seg-btn ${activeTarget === 'disabled' ? 'ajeito-seg-btn--active' : ''}" aria-pressed="${statePressed('disabled')}" data-state-target="disabled" title="${stateTitle('Variante disabled:', 'disabled')}">Desativado${stateDot('disabled')}</button>
            <button type="button" class="ajeito-seg-btn ${activeTarget === 'open' ? 'ajeito-seg-btn--active' : ''}" aria-pressed="${statePressed('open')}" data-state-target="open" title="${stateTitle('Aberto / ativo (data-[state=open], active:)', 'open')}">Aberto${stateDot('open')}</button>
          </div>
        </div>

        ${
activeTarget === 'focus' && !hasFocusState
? `
        <div class="ajeito-empty-row">
          <span>Sem estilo de foco.</span>
          <button type="button" class="ajeito-btn ajeito-btn--ghost" id="ajeito-action-add-focus" title="Adicionar Estado de Foco (anel acessível)">${AjeitoIcons.plus(12)}Adicionar anel</button>
        </div>
        `
: ''
}
        </details>

        ${
impactNotes.length > 0
? `
        <details id="ajeito-hud-impact-details">
          <summary id="ajeito-hud-impact-summary">Ver impactos (${impactNotes.length})</summary>
          <ul>${impactNotes.map((note) => `<li>${escapeHtml(note)}</li>`).join('')}</ul>
        </details>
        `
: ''
}
      </div>`;
}
function renderHudAccordions(v) {
return `<!-- B. Propriedades subordinadas à cascata (accordions) -->
      <div class="ajeito-accordion-group">
        <!-- 1. Layout -->
        ${renderLayoutSection.call(this, v)}
        ${renderGridSection.call(this, v)}
        ${v.activeTarget === 'default' ? renderLayoutActions.call(this, v.el) : ''}
        ${v.activeTarget === 'default' && v.targets.length === 1 ? renderComponentVariants.call(this, v.el) : ''}
        ${renderVariableControls.call(this, v)}

        <!-- 2. Cor -->
        ${renderColorsSection.call(this, v)}

        <!-- 3. Texto -->
        ${renderTypographySection.call(this, v)}

        <!-- 4. Borda -->
        ${renderBordersSection.call(this, v)}

        <!-- 5. Aparência -->
        ${renderAppearanceSection.call(this, v)}

        <!-- 6. Transição -->
        ${renderTransitionSection.call(this, v)}
      </div>`;
}
function renderHudDesignTab(v) {
return `
      <!-- ================= ABA DESIGN ================= -->

      ${renderHudContextSection.call(this, v)}

      ${renderHudAccordions.call(this, v)}
      `;
}
function bindHeaderAndTabs(b) {
const { el } = b;
this.hudEl.querySelector('#ajeito-hud-close')?.addEventListener('click', () => {
if (this.onClose) this.onClose();
else this.showForElement(null);
});
this.hudEl.querySelector('#ajeito-hud-edit-text')?.addEventListener('click', () => {
this.enableInlineTextEdit(el);
});
this.hudEl.querySelectorAll('.ajeito-accordion-header').forEach((header) => {
const sectionId = header.dataset.accordionHeader;
if (!sectionId) return;
const toggle = () => {
const item = this.hudEl.querySelector(`.ajeito-accordion-item[data-accordion-id="${sectionId}"]`);
const body = item?.querySelector('.ajeito-accordion-body');
const willBeOpen = !this.openSections.has(sectionId);
if (willBeOpen) {
this.openSections.add(sectionId);
item?.classList.add('ajeito-accordion-item--open');
header.setAttribute('aria-expanded', 'true');
if (body) body.hidden = false;
} else {
this.openSections.delete(sectionId);
item?.classList.remove('ajeito-accordion-item--open');
header.setAttribute('aria-expanded', 'false');
if (body) body.hidden = true;
if (this.openMenu && body && body.contains(this.openMenu.trigger)) {
this.closeFieldMenu();
}
}
this.recordUserSectionOverride(el, sectionId, willBeOpen);
if (willBeOpen && sectionId === 'variables') {
this.renderContent();
this.hudEl.querySelector('[data-accordion-header="variables"]')?.focus();
}
};
const isHeaderAction = (target) =>
Boolean((target)?.closest?.('.ajeito-revert-btn, button'));
header.addEventListener('click', (e) => {
if (isHeaderAction(e.target)) {
return;
}
toggle();
});
header.addEventListener('keydown', (e) => {
if (e.key === 'Enter' || e.key === ' ') {
if (isHeaderAction(e.target)) {
return;
}
e.preventDefault();
toggle();
}
});
});
this.hudEl.querySelectorAll('[data-hud-tab]').forEach((btn) => {
const activate = (tab) => {
this.currentTab = tab;
this.renderContent();
this.hudEl.querySelector(`#ajeito-hud-tab-${tab}`)?.focus();
};
btn.addEventListener('click', () => activate(btn.dataset.hudTab === 'dev' ? 'dev' : 'design'));
btn.addEventListener('keydown', (e) => {
if (!['Home', 'End', 'ArrowLeft', 'ArrowRight'].includes(e.key)) return;
e.preventDefault();
activate(e.key === 'Home' ? 'design' : e.key === 'End' ? 'dev' : this.currentTab === 'design' ? 'dev' : 'design');
});
});
this.hudEl.querySelectorAll('[data-dev-format]').forEach((btn) => {
btn.addEventListener('click', () => {
this.devModeFormat = (btn.dataset.devFormat) || 'tailwind';
this.renderContent();
});
});
}
function bindCodeCopy(b) {
const { el, record } = b;
const primaryFrame = record.componentStack[0] || {
componentName: 'Unknown',
atomicRole: 'atom',
fileName: null,
};
const flashCopied = (btn) => {
if (!btn) return;
const idleHtml = btn.innerHTML;
const idleLabel = btn.getAttribute('aria-label') || '';
btn.classList.add('ajeito-copy-btn--done');
btn.innerHTML = `${AjeitoIcons.check(12)}<span>Copiado</span>`;
btn.setAttribute('aria-label', 'Copiado');
setTimeout(() => {
btn.classList.remove('ajeito-copy-btn--done');
btn.innerHTML = idleHtml;
btn.setAttribute('aria-label', idleLabel);
}, 1500);
};
const copyToClipboard = async (text, btnSelector) => {
const btn = this.hudEl.querySelector(btnSelector);
try {
if (!navigator.clipboard) throw new Error('clipboard indisponível');
await navigator.clipboard.writeText(text);
flashCopied(btn);
} catch {
this.onToast?.('Não foi possível copiar. Selecione o texto e copie manualmente.', 'error');
}
};
this.hudEl.querySelector('#ajeito-copy-jsx')?.addEventListener('click', () => {
const jsxDiff = generateJsxDiffSnippet(record, primaryFrame, this.devModeFormat, el);
void copyToClipboard(jsxDiff.rawDiff, '#ajeito-copy-jsx');
});
this.hudEl.querySelector('#ajeito-copy-cssmodule')?.addEventListener('click', () => {
const cssMod = detectCssModuleClass(record.originalClasses, primaryFrame.componentName, record.tagName);
const rule = generateCssModuleRule(record, cssMod.className);
void copyToClipboard(rule.cleanCss, '#ajeito-copy-cssmodule');
});
this.hudEl.querySelector('#ajeito-copy-tw')?.addEventListener('click', () => {
const snippet = this.hudEl.querySelector('#ajeito-tw-classes-preview')?.textContent?.trim() || '';
void copyToClipboard(snippet, '#ajeito-copy-tw');
});
this.hudEl.querySelector('#ajeito-copy-props')?.addEventListener('click', () => {
const snippet = this.hudEl.querySelector('#ajeito-props-snippet')?.textContent?.trim() || '';
void copyToClipboard(snippet, '#ajeito-copy-props');
});
}
function bindMenusAndBreadcrumbs(b) {
const { el, ctx, edit } = b;
this.hudEl.querySelectorAll('[data-field-menu]').forEach((trigger) => {
const key = trigger.dataset.fieldMenu || '';
trigger.addEventListener('click', (e) => {
e.preventDefault();
e.stopPropagation();
this.toggleFieldMenu(key, trigger, ctx);
});
trigger.addEventListener('keydown', (e) => {
if (e.key === 'ArrowDown' && !(this.openMenu && this.openMenu.key === key)) {
e.preventDefault();
this.openFieldMenu(key, trigger, true, ctx);
}
});
});
const trail = this.hudEl.querySelector('.ajeito-breadcrumbs-trail');
if (trail) {
trail.scrollLeft = trail.scrollWidth;
}
const hierarchy = SelectionEngine.getElementHierarchy(el, 5);
this.hudEl.querySelectorAll('[data-ancestor-idx]').forEach((btn) => {
btn.addEventListener('click', () => {
const idx = parseInt(btn.dataset.ancestorIdx || '0', 10);
const targetAncestor = hierarchy[idx];
if (targetAncestor && this.onSelectElement) {
this.onSelectElement(targetAncestor);
}
});
});
const reactHierarchy = SelectionEngine.getReactComponentHierarchy(el, 5);
this.hudEl.querySelectorAll('[data-react-comp-idx]').forEach((btn) => {
btn.addEventListener('click', () => {
const idx = parseInt(btn.dataset.reactCompIdx || '0', 10);
const targetComp = reactHierarchy[idx];
if (targetComp && targetComp.domElement && this.onSelectElement) {
this.onSelectElement(targetComp.domElement);
}
});
});
this.hudEl.querySelector('#ajeito-jump-parent')?.addEventListener('click', () => {
this.onJumpParent?.();
});
this.hudEl.querySelector('#ajeito-jump-child')?.addEventListener('click', () => {
this.onJumpChild?.();
});
this.hudEl.querySelector('#ajeito-action-add-focus')?.addEventListener('click', () => {
this.gridTrackEditor?.keepForSelection(null);
this.store.setElementStateTarget(el, 'focus');
edit('borderWidth', '2px', { stateTarget: 'focus' });
edit('borderColor', '#38bdf8', { stateTarget: 'focus' });
edit('borderStyle', 'solid', { stateTarget: 'focus' });
this.renderContent();
this.onUpdateOverlay();
});
}
function bindDragAndCascadeContext(b) {
const { el } = b;
const dragHeader = this.hudEl.querySelector('#ajeito-hud-drag');
if (dragHeader) {
bindDragStart(dragHeader, (e) => {
if ((e.target).closest('#ajeito-hud-close')) return;
e.preventDefault();
const rect = this.hudEl.getBoundingClientRect();
const offsetX = e.clientX - rect.left;
const offsetY = e.clientY - rect.top;
listenForDrag(e.pointerId, (moveEvt) => {
if (!b.isLive()) return;
this.userDraggedPosition = { x: moveEvt.clientX - offsetX, y: moveEvt.clientY - offsetY };
this.reposition();
}, () => {});
});
}
this.hudEl.querySelectorAll('[data-scope]').forEach((btn) => {
btn.addEventListener('click', () => {
const scope = btn.dataset.scope;
this.store.setElementTargetScope(el, scope);
this.renderContent();
this.onUpdateOverlay();
});
});
this.hudEl.querySelectorAll('[data-list-scope]').forEach((btn) => {
btn.addEventListener('click', () => {
const listScope = btn.dataset.listScope;
this.store.setElementListScope(el, listScope);
this.renderContent();
this.onUpdateOverlay();
});
});
this.hudEl.querySelectorAll('[data-state-target]').forEach((btn) => {
btn.addEventListener('click', () => {
const target = btn.dataset.stateTarget;
if (target !== 'default') this.gridTrackEditor?.keepForSelection(null);
this.store.setElementStateTarget(el, target);
if (target === 'disabled') {
this.openSections.add('disabled');
}
this.renderContent();
this.onUpdateOverlay();
});
});
}
function bindCascadeRevert(b) {
const { el, record } = b;
this.hudEl.querySelectorAll('[data-revert]').forEach((btn) => {
btn.addEventListener('click', (e) => {
e.stopPropagation();
const section = btn.dataset.revert;
const target = record.behaviorContext.activeStateTarget;
if (target === 'default') return;
if (section === 'colors') {
this.store.removeStateStyleOverride(el, 'backgroundColor', target);
this.store.removeStateStyleOverride(el, 'color', target);
} else if (section === 'typography') {
this.store.removeStateStyleOverride(el, 'fontFamily', target);
this.store.removeStateStyleOverride(el, 'fontWeight', target);
this.store.removeStateStyleOverride(el, 'fontSize', target);
} else if (section === 'borders') {
this.store.removeStateStyleOverride(el, 'borderWidth', target);
this.store.removeStateStyleOverride(el, 'borderColor', target);
this.store.removeStateStyleOverride(el, 'borderRadius', target);
} else if (section === 'spacing') {
this.store.removeStateStyleOverride(el, 'padding', target);
this.store.removeStateStyleOverride(el, 'paddingTop', target);
this.store.removeStateStyleOverride(el, 'gap', target);
for (const prop of ADVANCED_FLEX_PROPERTIES) this.resetEditToOriginal(b.ctx, prop);
} else if (section === 'opacity') {
this.store.removeStateStyleOverride(el, 'opacity', target);
this.store.removeStateStyleOverride(el, 'cursor', target);
} else if (section === 'transitions') {
this.store.removeStateStyleOverride(el, 'transitionProperty', target);
this.store.removeStateStyleOverride(el, 'transitionDuration', target);
this.store.removeStateStyleOverride(el, 'transitionTimingFunction', target);
}
this.renderContent();
this.onUpdateOverlay();
});
});
}
function bindColorControls(b) {
const { el, isLive, edit, stateTargetNow } = b;
let bgPicked = false;
const getContrastBg = () =>
bgPicked || bgInput?.closest('[data-bg-inherited="false"]') ? bgInput?.value : undefined;
const updateWCAGBadge = () => {
const bgVal = getContrastBg();
const fgVal = fgInput?.value;
const contrast = SessionStore.computeElementContrast(el, fgVal, bgVal);
const badge = this.hudEl.querySelector('.ajeito-wcag-badge');
if (badge) {
const wcagPass = contrast.wcagLevel !== 'FAIL';
const wcagClass = wcagPass ? 'ajeito-wcag-badge--pass' : 'ajeito-wcag-badge--fail';
const typeIcon =
contrast.backgroundType === 'gradient'
? AjeitoIcons.palette(10)
: contrast.backgroundType === 'image'
? AjeitoIcons.image(10)
: '';
badge.className = `ajeito-wcag-badge ${wcagClass}`;
let tooltip = `Contraste WCAG 2.1: ${contrast.contrastRatio}:1 entre texto (${contrast.foregroundHex}) e fundo (${contrast.backgroundHex})`;
if (contrast.backgroundType && contrast.backgroundType !== 'solid') {
tooltip += ` · fundo ${contrast.backgroundType === 'gradient' ? 'gradiente' : 'imagem'}: mín. ${contrast.minContrastRatio}:1 (${contrast.worstBackgroundHex}), máx. ${contrast.maxContrastRatio}:1 em ${contrast.sampledBackgrounds?.length || 0} pontos`;
}
badge.title = tooltip;
badge.innerHTML = `${typeIcon}${formatContrastBadgeText(contrast)}`;
}
const autofixBtn1 = this.hudEl.querySelector('#ajeito-action-autofix-contrast');
const autofixBtn2 = this.hudEl.querySelector('#ajeito-btn-autofix-color');
const shouldShow = Boolean(contrast.canAutoFix && contrast.autoFixHex);
for (const btn of [autofixBtn1, autofixBtn2]) {
if (!btn) continue;
btn.hidden = !shouldShow;
if (contrast.autoFixHex) {
btn.title = `Corrigir contraste para 4.5:1 (${contrast.autoFixHex})`;
}
}
};
const updateColorChip = (chip, hex) => {
if (!chip) return;
const preview = chip.querySelector('.ajeito-swatch-preview');
const hexSpan = chip.querySelector('.ajeito-swatch-hex');
if (preview) preview.style.setProperty('--swatch', hex);
if (hexSpan) hexSpan.textContent = hex.toUpperCase();
chip.querySelector('.ajeito-token-pill')?.remove();
chip.querySelector('.ajeito-swatch-label')?.remove();
chip.classList.remove('ajeito-color-chip--inherited', 'ajeito-color-chip--token');
};
const handleAutoFix = () => {
const currentContrast = SessionStore.computeElementContrast(el, fgInput?.value, getContrastBg());
if (!currentContrast.autoFixHex) return;
const targetHex = currentContrast.autoFixHex;
this.store.recordStyleChange(el, 'color', targetHex, {
actionType: 'wcag-autofix',
exactValueRequested: true,
});
if (fgInput) fgInput.value = targetHex;
updateColorChip(this.hudEl.querySelector('#ajeito-chip-fg'), targetHex);
updateWCAGBadge();
this.onUpdateOverlay();
this.onToast?.(`Contraste corrigido · texto ${targetHex.toUpperCase()}`, 'success');
};
this.hudEl.querySelector('#ajeito-action-autofix-contrast')?.addEventListener('click', handleAutoFix);
this.hudEl.querySelector('#ajeito-btn-autofix-color')?.addEventListener('click', handleAutoFix);
const bgInput = this.hudEl.querySelector('#ajeito-color-bg');
const bgChip = this.hudEl.querySelector('#ajeito-chip-bg');
bgChip?.addEventListener('click', (e) => {
this.activePaletteTarget = 'bg';
if (e.target !== bgInput) bgInput?.click();
});
this.hudEl.querySelectorAll('.ajeito-color-chip[role="button"]').forEach((chip) => {
chip.addEventListener('keydown', (e) => {
if (e.key === 'Enter' || e.key === ' ') {
e.preventDefault();
(chip.querySelector('.ajeito-color-input'))?.click();
}
});
});
const handleBgColorChange = () => {
if (!bgInput) return;
if (!isValidHexColor(bgInput.value)) return;
bgPicked = true;
const activeTarget = stateTargetNow();
edit('backgroundColor', bgInput.value, { stateTarget: activeTarget });
edit('backgroundImage', 'none', { stateTarget: activeTarget });
updateColorChip(bgChip, bgInput.value);
bgChip?.setAttribute('data-bg-inherited', 'false');
if (isLive()) updateWCAGBadge();
this.onUpdateOverlay();
};
bgInput?.addEventListener('input', handleBgColorChange);
bgInput?.addEventListener('change', handleBgColorChange);
const fgInput = this.hudEl.querySelector('#ajeito-color-fg');
const fgChip = this.hudEl.querySelector('#ajeito-chip-fg');
fgChip?.addEventListener('click', (e) => {
this.activePaletteTarget = 'fg';
if (e.target !== fgInput) fgInput?.click();
});
const handleFgColorChange = () => {
if (!fgInput) return;
if (!isValidHexColor(fgInput.value)) return;
edit('color', fgInput.value, { stateTarget: stateTargetNow() });
updateColorChip(fgChip, fgInput.value);
if (isLive()) updateWCAGBadge();
this.onUpdateOverlay();
};
fgInput?.addEventListener('input', handleFgColorChange);
fgInput?.addEventListener('change', handleFgColorChange);
const borderInput = this.hudEl.querySelector('#ajeito-color-border');
const borderChip = this.hudEl.querySelector('#ajeito-chip-border');
borderChip?.addEventListener('click', (e) => {
this.activePaletteTarget = 'border';
if (e.target !== borderInput) borderInput?.click();
});
const handleBorderColorChange = () => {
if (!borderInput) return;
if (!isValidHexColor(borderInput.value)) return;
const activeTarget = stateTargetNow();
edit('borderColor', borderInput.value, { stateTarget: activeTarget });
edit('borderStyle', 'solid', { stateTarget: activeTarget });
updateColorChip(borderChip, borderInput.value);
this.onUpdateOverlay();
};
borderInput?.addEventListener('input', handleBorderColorChange);
borderInput?.addEventListener('change', handleBorderColorChange);
this.hudEl.querySelector('#ajeito-btn-toggle-palette')?.addEventListener('click', () => {
this.isPaletteOpen = !this.isPaletteOpen;
this.renderContent();
});
this.hudEl.querySelectorAll('[data-palette-target]').forEach((btn) => {
btn.addEventListener('click', () => {
this.activePaletteTarget = (btn.dataset.paletteTarget) || 'bg';
this.renderContent();
});
});
this.hudEl.querySelectorAll('[data-palette-family]').forEach((btn) => {
btn.addEventListener('click', () => {
this.selectedPaletteFamily = btn.dataset.paletteFamily || 'blue';
this.renderContent();
});
});
this.hudEl.querySelectorAll('[data-palette-hex]').forEach((btn) => {
btn.addEventListener('click', () => {
const hex = btn.dataset.paletteHex;
const token = btn.dataset.paletteToken;
const target = this.activePaletteTarget;
const prop = target === 'bg' ? 'backgroundColor' : target === 'fg' ? 'color' : 'borderColor';
const twPrefix = target === 'bg' ? 'bg' : target === 'fg' ? 'text' : 'border';
const activeTarget = stateTargetNow();
const statePrefix = activeTarget !== 'default' ? `${activeTarget}:` : '';
const fullTwClass = `${statePrefix}${twPrefix}-${token}`;
edit(prop, hex, {
tailwindIntent: fullTwClass,
tokenName: token,
exactValueRequested: false,
stateTarget: activeTarget,
});
if (target === 'bg') {
edit('backgroundImage', 'none', {
stateTarget: activeTarget,
});
}
if (target === 'border') {
edit('borderStyle', 'solid', { stateTarget: activeTarget });
}
if (target === 'bg' && bgInput) bgInput.value = hex;
if (target === 'fg' && fgInput) fgInput.value = hex;
if (target === 'border' && borderInput) borderInput.value = hex;
if (isLive()) this.renderContent();
this.onUpdateOverlay();
});
});
this.hudEl.querySelector('#ajeito-eyedropper')?.addEventListener('click', async () => {
try {
const dropper = new (window).EyeDropper();
const result = await dropper.open();
if (result?.sRGBHex && isValidHexColor(result.sRGBHex)) {
edit('backgroundColor', result.sRGBHex, {
exactValueRequested: true,
stateTarget: stateTargetNow(),
});
bgPicked = true;
if (bgInput) bgInput.value = result.sRGBHex;
updateColorChip(bgChip, result.sRGBHex);
bgChip?.setAttribute('data-bg-inherited', 'false');
if (isLive()) updateWCAGBadge();
this.onUpdateOverlay();
}
} catch {
}
});
}
function bindScrubberFields(b) {
const { ctx, isLive, edit } = b;
const bindScrubberField = (
containerSelector,
inputSelector,
cssProp,
gridStep
) => {
const container = this.hudEl.querySelector(containerSelector);
const input = this.hudEl.querySelector(inputSelector);
const label = container?.querySelector('.ajeito-scrubber-label');
if (!input || !label) return;
const minValue = getScrubberMinValue(cssProp);
input.min = String(minValue);
let borderStyleEnsured = false;
const ensureBorderStyle = (num) => {
if (cssProp !== 'borderWidth' || num <= 0 || borderStyleEnsured) return;
borderStyleEnsured = true;
const currentStyle = isEditableTarget(ctx.primary) ? window.getComputedStyle(ctx.primary).borderTopStyle : 'solid';
if (!currentStyle || currentStyle === 'none' || currentStyle === 'hidden') {
edit('borderStyle', 'solid');
}
};
const handleInputOrChange = (evt) => {
const num = parseFloat(input.value);
if (!Number.isFinite(num) || num < minValue) {
if (evt.type === 'change' && isEditableTarget(ctx.primary)) {
const current = parseFloat(window.getComputedStyle(ctx.primary)[cssProp]);
input.value = String(Number.isNaN(current) ? minValue : Math.max(minValue, current));
}
return;
}
edit(cssProp, `${num}px`, {
exactValueRequested: true,
});
ensureBorderStyle(num);
this.onUpdateOverlay();
};
input.addEventListener('input', handleInputOrChange);
input.addEventListener('change', handleInputOrChange);
bindDragStart(label, (e) => {
e.preventDefault();
e.stopPropagation();
this.activeScrub?.cancel();
const initialVal = parseFloat(input.value) || 0;
const undoDepth = this.store.getUndoCount();
let virtualVal = initialVal;
let lastApplied = initialVal;
let lastClientX = e.clientX;
let isDragging = true;
let hadPointerLock = false;
const usePointerLock = e.pointerId === undefined;
if (usePointerLock) {
try {
const lockPromise = label.requestPointerLock?.();
if (lockPromise && typeof lockPromise.catch === 'function') {
lockPromise.catch(() => {});
}
} catch {
}
}
label.classList.add('is-dragging', 'ajeito-scrubber-label--dragging');
container?.classList.add('is-dragging', 'ajeito-scrubber-field--dragging');
const prevBodyCursor = document.body.style.cursor;
document.body.style.cursor = 'ew-resize';
const updateModifierVisuals = (evt) => {
if (evt.shiftKey) {
label.classList.add('ajeito-scrubber-label--accelerated');
label.classList.remove('ajeito-scrubber-label--precision');
} else if (evt.altKey) {
label.classList.add('ajeito-scrubber-label--precision');
label.classList.remove('ajeito-scrubber-label--accelerated');
} else {
label.classList.remove('ajeito-scrubber-label--accelerated', 'ajeito-scrubber-label--precision');
}
};
const onMove = (moveEvt) => {
if (!isDragging) return;
if (!isLive()) {
cleanupDrag(false);
return;
}
let dx = 0;
if (usePointerLock && typeof moveEvt.movementX === 'number' &&
!Number.isNaN(moveEvt.movementX) && moveEvt.movementX !== 0) {
dx = moveEvt.movementX;
} else {
dx = moveEvt.clientX - lastClientX;
}
lastClientX = moveEvt.clientX;
if (dx === 0) return;
updateModifierVisuals(moveEvt);
const isShift = moveEvt.shiftKey;
const isCtrlMeta = moveEvt.ctrlKey || moveEvt.metaKey;
const isAlt = moveEvt.altKey;
const isFidelityExact = this.store.getDesignFidelity() === 'exact-pixel';
let speedMultiplier = 1;
let isExact = isFidelityExact;
if (isShift && isCtrlMeta) {
speedMultiplier = 100;
isExact = true;
} else if (isShift) {
speedMultiplier = 10;
} else if (isCtrlMeta) {
speedMultiplier = 5;
} else if (isAlt) {
speedMultiplier = 0.25;
isExact = true;
}
const baseStep = isExact ? 1 : gridStep;
const deltaValue = (dx / 3) * speedMultiplier * baseStep;
virtualVal += deltaValue;
if (virtualVal < minValue) {
virtualVal = minValue;
}
let nextVal = 0;
if (isExact) {
nextVal = Math.max(minValue, Math.round(virtualVal));
} else {
nextVal = Math.max(minValue, Math.round(virtualVal / gridStep) * gridStep);
}
if (nextVal !== lastApplied) {
lastApplied = nextVal;
input.value = String(nextVal);
edit(cssProp, `${nextVal}px`, {
exactValueRequested: isExact,
});
ensureBorderStyle(nextVal);
this.onUpdateOverlay();
}
};
const cleanupDrag = (rerender = true) => {
if (!isDragging) return;
isDragging = false;
if (this.activeScrub === scrubHandle) this.activeScrub = null;
stopTrackingDrag();
document.removeEventListener('pointerlockchange', onLockChange);
window.removeEventListener('keydown', onKeyDown, true);
const rootNode = label.getRootNode();
const isLocked = usePointerLock && (document.pointerLockElement === label ||
(rootNode && rootNode.pointerLockElement === label) ||
Boolean(document.pointerLockElement));
if (isLocked) {
try {
document.exitPointerLock?.();
} catch {
}
}
label.classList.remove(
'is-dragging',
'ajeito-scrubber-label--dragging',
'ajeito-scrubber-label--accelerated',
'ajeito-scrubber-label--precision'
);
container?.classList.remove('is-dragging', 'ajeito-scrubber-field--dragging');
document.body.style.cursor = prevBodyCursor;
if (rerender && isLive()) this.renderContent();
};
const scrubHandle = { cancel: () => {
cleanupDrag(false);
this.store.rollbackToUndoDepth(undoDepth);
this.onUpdateOverlay();
if (isLive()) this.renderContent();
} };
this.activeScrub = scrubHandle;
const onLockChange = () => {
const rootNode = label.getRootNode();
const currentLock = (rootNode && rootNode.pointerLockElement) || document.pointerLockElement;
if (currentLock) hadPointerLock = true;
else if (hadPointerLock && isDragging) scrubHandle.cancel();
};
const onKeyDown = (keyEvt) => {
if (keyEvt.key === 'Escape' && !keyEvt.isComposing) {
keyEvt.preventDefault();
scrubHandle.cancel();
}
};
const stopTrackingDrag = listenForDrag(e.pointerId, onMove, (upEvent) => {
if (upEvent) cleanupDrag();
else scrubHandle.cancel();
});
if (usePointerLock) document.addEventListener('pointerlockchange', onLockChange);
window.addEventListener('keydown', onKeyDown, true);
});
};
bindScrubberField('#ajeito-scrubber-padding', '#ajeito-input-padding', 'padding', 4);
bindScrubberField('#ajeito-scrubber-radius', '#ajeito-input-radius', 'borderRadius', 2);
bindScrubberField('#ajeito-scrubber-gap', '#ajeito-input-gap', 'gap', 4);
bindScrubberField('#ajeito-scrubber-font-size', '#ajeito-input-font-size', 'fontSize', 2);
bindScrubberField('#ajeito-scrubber-border-width', '#ajeito-input-border-width', 'borderWidth', 1);
}
function bindOpacityField(b) {
const { ctx, edit } = b;
const opacityInput = this.hudEl.querySelector('#ajeito-input-opacity');
if (opacityInput) {
opacityInput.min = '0';
opacityInput.max = '100';
const handleOpacityInput = (evt) => {
const pct = parseFloat(opacityInput.value);
if (!Number.isFinite(pct) || pct < 0 || pct > 100) {
if (evt.type === 'change' && isEditableTarget(ctx.primary)) {
const current = parseFloat(window.getComputedStyle(ctx.primary).opacity);
opacityInput.value = String(Math.round((Number.isNaN(current) ? 1 : current) * 100));
}
return;
}
edit('opacity', String(Math.round(pct) / 100), {
exactValueRequested: true,
});
this.onUpdateOverlay();
};
opacityInput.addEventListener('input', handleOpacityInput);
opacityInput.addEventListener('change', handleOpacityInput);
}
}
function bindFontFamilyField(b) {
const { isLive, edit } = b;
const input = this.hudEl.querySelector('#ajeito-input-font-family');
if (!input) return;
const hint = this.hudEl.querySelector('#ajeito-font-family-hint');
const renderedValue = input.value;
const setInvalid = (message) => {
input.setAttribute('aria-invalid', 'true');
if (hint) {
hint.textContent = message;
hint.hidden = false;
}
};
const clearInvalid = () => {
input.setAttribute('aria-invalid', 'false');
if (hint) {
hint.textContent = '';
hint.hidden = true;
}
};
input.addEventListener('input', () => {
const result = validateFontFamilyInput(input.value);
if (result.ok || result.reason === 'empty') clearInvalid();
else setInvalid(result.message || 'Valor inválido.');
});
const commit = () => {
const result = validateFontFamilyInput(input.value);
if (!result.ok) {
if (result.reason === 'empty') {
input.value = renderedValue;
clearInvalid();
} else {
setInvalid(result.message || 'Valor inválido.');
}
return;
}
clearInvalid();
const value = result.value;
edit('fontFamily', value, { exactValueRequested: true });
this.onUpdateOverlay();
if (!isLive()) return;
input.value = value;
const label = fontFamilyLabel(value, true);
const trigger = this.hudEl.querySelector('[data-field-menu="fontFamily"]');
const valueEl = trigger?.querySelector('.ajeito-field-value');
if (valueEl) valueEl.textContent = label;
trigger?.setAttribute('aria-label', `Família: ${label}`);
this.fieldMenus.set('fontFamily', buildFontFamilyMenuHtml(classifyFontFamily(value), false));
};
input.addEventListener('change', commit);
input.addEventListener('keydown', (e) => {
if (e.key === 'Enter') {
e.preventDefault();
commit();
}
});
}
function bindFlexControls(b) {
const { isLive, edit } = b;
bindAdvancedFlexControls.call(this, b);
this.hudEl.querySelectorAll('[data-flex-dir]').forEach((btn) => {
btn.addEventListener('click', () => {
if (btn.getAttribute('aria-pressed') === 'true') return;
const dir = btn.dataset.flexDir;
edit('display', 'flex');
edit('flexDirection', dir);
if (isLive()) this.renderContent();
this.onUpdateOverlay();
});
});
const centerBtn = this.hudEl.querySelector('[data-flex-center]');
centerBtn?.addEventListener('click', () => {
const isOn = centerBtn.getAttribute('aria-pressed') === 'true';
if (isOn) {
edit('alignItems', 'normal');
edit('justifyContent', 'normal');
} else {
edit('display', 'flex');
edit('alignItems', 'center');
edit('justifyContent', 'center');
}
if (isLive()) this.renderContent();
this.onUpdateOverlay();
});
}
function bindHUDListeners(el) {
const record = this.store.ensureRecord(el);
const ctx = this.captureEditContext(el, record);
this.renderEditCtx = ctx;
const isLive = () => ctx.epoch === this.renderEpoch;
const edit = (prop, val, options) =>
this.applyEdit(ctx, prop, val, options);
const stateTargetNow = () => this.resolveEditStateTarget(ctx);
const b = { el, record, ctx, isLive, edit, stateTargetNow };
bindHeaderAndTabs.call(this, b);
bindCodeCopy.call(this, b);
bindMenusAndBreadcrumbs.call(this, b);
bindDragAndCascadeContext.call(this, b);
bindGridControls.call(this, b);
bindLayoutActions.call(this, b);
bindDesignSystemControls.call(this, b);
bindColorControls.call(this, b);
bindCascadeRevert.call(this, b);
bindOpacityField.call(this, b);
bindScrubberFields.call(this, b);
bindDimensionControls.call(this, b);
bindFontFamilyField.call(this, b);
bindFlexControls.call(this, b);
}
function renderContent() {
const el = this.activeElement;
if (!el) return;
const targets = this.allSelectedElements.length ? this.allSelectedElements : [el];
const v = buildHudViewModel.call(this, el, targets);
const { reopenMenuKey } = v;
const sameTarget = this.renderEditCtx?.primary === el;
const active = (this.hudEl.getRootNode()).activeElement;
const control = sameTarget && active instanceof HTMLElement && this.hudEl.contains(active) ? active : null;
const identity = control && ['id', 'data-hud-tab', 'data-accordion-header', 'data-scope', 'data-list-scope',
'data-state-target', 'data-field-menu', 'data-palette-family', 'data-palette-target', 'data-palette-token',
'data-flex-dir', 'data-dev-format']
.map((attr) => [attr, control.getAttribute(attr)]).find(([, value]) => value);
const openDetails = sameTarget ? Array.from(this.hudEl.querySelectorAll('details[open][id]'), (detail) => detail.id) : [];
const panelId = `#ajeito-hud-panel-${this.currentTab}`;
const scrollTop = sameTarget ? this.hudEl.querySelector(panelId)?.scrollTop || 0 : 0;
this.hudEl.innerHTML = `${renderHudHeader.call(this, v)}

      <div class="ajeito-hud-body" role="tabpanel" id="ajeito-hud-panel-${this.currentTab}" aria-labelledby="ajeito-hud-tab-${this.currentTab}">
      ${this.currentTab === 'dev' ? renderHudCodeTab.call(this, v) : renderHudDesignTab.call(this, v)}
      </div>
      <div role="tabpanel" id="ajeito-hud-panel-${this.currentTab === 'dev' ? 'design' : 'dev'}" aria-labelledby="ajeito-hud-tab-${this.currentTab === 'dev' ? 'design' : 'dev'}" hidden></div>
      ${SessionStore.generateTailwindColorDatalistHtml('ajeito-tailwind-palette')}
    `;
for (const id of openDetails) this.hudEl.querySelector(`#${id}`)?.setAttribute('open', '');
bindHUDListeners.call(this, el);
const panel = this.hudEl.querySelector(panelId);
if (panel) panel.scrollTop = scrollTop;
if (identity) {
const [attr, value] = identity;
const next = this.hudEl.querySelector(`[${attr}="${CSS.escape(value)}"]`);
next?.focus({ preventScroll: true });
}
this.reposition();
if (reopenMenuKey) {
const nextTrigger = this.hudEl.querySelector(`[data-field-menu="${reopenMenuKey}"]`);
if (nextTrigger && this.fieldMenus.has(reopenMenuKey)) {
this.openFieldMenu(reopenMenuKey, nextTrigger, false);
} else {
this.closeFieldMenu();
}
}
}
function renderHudHeader(v) {
const {
record, primaryFrame, breadcrumbsHtml, hasReactHierarchy, reactBreadcrumbsHtml, fileTooltip, roleKey,
roleLabel,
} = v;
return `
      <div class="ajeito-hud-sticky-header">
        <!-- Linha de título (arrastável) -->
        <div class="ajeito-hud-header" id="ajeito-hud-drag">
          <div class="ajeito-hud-title">
            <span class="ajeito-badge ajeito-hud-role ajeito-hud-role--${roleKey}" title="Papel no Design Atômico">${escapeHtml(roleLabel)}</span>
            ${primaryFrame.isServerComponent ? `<span class="ajeito-badge ajeito-badge--accent ajeito-rsc-pill--server" title="${escapeHtml(primaryFrame.rscReason || 'React Server Component')}">RSC</span>` : ''}
            <span class="ajeito-hud-name" title="${escapeHtml(primaryFrame.componentName)}">${escapeHtml(primaryFrame.componentName)}</span>
            <span class="ajeito-hud-file" title="${escapeHtml(fileTooltip)}">${escapeHtml(primaryFrame.fileName ? primaryFrame.fileName.split('/').pop() || '' : `<${record.tagName}>`)}</span>
          </div>
          <button type="button" class="ajeito-icon-btn" id="ajeito-hud-close" aria-label="Fechar (Esc)" title="Fechar (Esc)">${AjeitoIcons.x(14)}</button>
        </div>

        ${
this.allSelectedElements.length > 1
? `<div class="ajeito-hud-multi-banner"><span>${this.allSelectedElements.length} itens selecionados · Primário: ${escapeHtml(primaryFrame.componentName)}${this.activeElement?.id ? ` #${escapeHtml(this.activeElement.id)}` : ''}. Estilos editam o conjunto. Texto, dimensões e alcance editam o primário. Estado escolhe a variante dos estilos do conjunto.</span></div>`
: ''
}

        <!-- Abas: Design | Código -->
        <div class="ajeito-hud-tabs" role="tablist" aria-label="Painel">
          ${(['design', 'dev']).map((tab) => `<button type="button" role="tab" id="ajeito-hud-tab-${tab}" aria-controls="ajeito-hud-panel-${tab}" tabindex="${this.currentTab === tab ? 0 : -1}" class="ajeito-hud-tab ${this.currentTab === tab ? 'ajeito-hud-tab--active' : ''}" aria-selected="${this.currentTab === tab}" data-hud-tab="${tab}">${tab === 'design' ? 'Design' : 'Código'}</button>`).join('')}
        </div>

        <!-- Trilha única (React quando existir; senão DOM) + saltos pai/filho -->
        <div class="ajeito-breadcrumbs-section">
          ${
hasReactHierarchy
? `<nav class="ajeito-breadcrumbs-trail ajeito-breadcrumbs-trail--react" aria-label="Componentes React" title="Componentes React">${reactBreadcrumbsHtml}</nav>`
: `<nav class="ajeito-breadcrumbs-trail" aria-label="Hierarquia DOM" title="Hierarquia DOM">${breadcrumbsHtml}</nav>`
}
          <div class="ajeito-breadcrumbs-actions">
            <button type="button" class="ajeito-icon-btn" id="ajeito-jump-parent" aria-label="Selecionar pai (Shift+Enter)" title="Selecionar pai (Shift+Enter)">${AjeitoIcons.arrowUp(14)}</button>
            <button type="button" class="ajeito-icon-btn" id="ajeito-jump-child" aria-label="Selecionar filho (Enter)" title="Selecionar filho (Enter)">${AjeitoIcons.arrowDown(14)}</button>
          </div>
        </div>
      </div>`;
}
class FloatingHUD {
uiLayer;
store;
shield;
onUpdateOverlay;
onSelectElement;
onJumpParent;
onJumpChild;
onToast;
onClose;
onResizeDimension;
gridTrackEditor;
containerGuides;
onStructureEdit;
designSystem = new DesignSystemControls();
hudEl;
menuEl = null;
fieldMenus = new Map();
openMenu   = null;
boundMenuOutsidePointer;
boundMenuViewportChange;
activeElement = null;
allSelectedElements = [];
renderEpoch = 0;
renderEditCtx = null;
activeScrub = null;
userDraggedPosition = null;
currentTab = 'design';
devModeFormat = 'tailwind';
inlineToolbarEl = null;
activeInlineEdit = null;
isPaletteOpen = false;
selectedPaletteFamily = 'blue';
activePaletteTarget = 'bg';
openSections = new Set([
'colors',
'typography',
'borders',
'spacing',
]);
userExpandedSections = new Map();
inferOptimalOpenSections(el, role, activeStateTarget) {
return inferOptimalOpenSections(el, role, activeStateTarget);
}
applyContextualSections(el, rec) {
const record = rec || this.store.ensureRecord(el);
const primaryFrame = record.componentStack?.[0] || {
componentName: `<${record.tagName || el.tagName || 'div'}>`,
atomicRole: 'atom',
fileName: null,
};
const activeTarget = record.behaviorContext?.activeStateTarget || 'default';
const optimal = this.inferOptimalOpenSections(el, primaryFrame.atomicRole, activeTarget);
const typeKey = (el.tagName || '').toLowerCase();
const elementOverride = this.userExpandedSections.get(el);
const typeOverride = typeKey ? this.userExpandedSections.get(typeKey) : undefined;
if (elementOverride) {
this.openSections = new Set(elementOverride);
} else if (typeOverride) {
this.openSections = new Set(typeOverride);
} else {
this.openSections = new Set(optimal);
}
if (activeTarget === 'disabled') {
this.openSections.add('disabled');
}
}
recordUserSectionOverride(el, sectionId, willBeOpen) {
if (willBeOpen) {
this.openSections.add(sectionId);
} else {
this.openSections.delete(sectionId);
}
this.userExpandedSections.set(el, new Set(this.openSections));
const typeKey = (el.tagName || '').toLowerCase();
if (typeKey) {
this.userExpandedSections.set(typeKey, new Set(this.openSections));
}
}
constructor(uiLayer, store, shield, onUpdateOverlay, onSelectElement, onJumpParent, onJumpChild, onToast) {
this.uiLayer = uiLayer;
this.store = store;
this.shield = shield;
this.onUpdateOverlay = onUpdateOverlay;
this.onSelectElement = onSelectElement;
this.onJumpParent = onJumpParent;
this.onJumpChild = onJumpChild;
this.onToast = onToast;
this.hudEl = document.createElement('div');
this.hudEl.className = 'ajeito-hud';
this.hudEl.style.display = 'none';
this.hudEl.style.flexDirection = 'column';
this.uiLayer.appendChild(this.hudEl);
this.hudEl.addEventListener('toggle', () => this.reposition(), true);
this.boundMenuOutsidePointer = (e) => this.handleMenuOutsidePointer(e);
this.boundMenuViewportChange = () => this.closeFieldMenu();
this.createFieldMenu();
if (typeof window !== 'undefined') {
window.addEventListener('resize', () => this.reposition());
window.visualViewport?.addEventListener('resize', () => this.reposition());
window.visualViewport?.addEventListener('scroll', () => this.reposition());
}
}
renderAccordionSection(sectionId, title, statusHtml, bodyHtml) {
return renderAccordionSection.call(this, sectionId, title, statusHtml, bodyHtml);
}
createFieldMenu() {
createFieldMenu.call(this);
}
toggleFieldMenu(key, trigger, editCtx) {
toggleFieldMenu.call(this, key, trigger, editCtx);
}
openFieldMenu(key, trigger, focusItem = true, editCtx = this.renderEditCtx) {
openFieldMenu.call(this, key, trigger, focusItem, editCtx);
}
positionFieldMenu() {
positionFieldMenu.call(this);
}
handleMenuOutsidePointer(e) {
handleMenuOutsidePointer.call(this, e);
}
closeFieldMenu() {
closeFieldMenu.call(this);
}
applyPresetFromItem(item, ctx) {
applyPresetFromItem.call(this, item, ctx);
}
renderNumberField(opts) {
return renderNumberField.call(this, opts);
}
renderSelectField(label, valueLabel, menuKey) {
return renderSelectField.call(this, label, valueLabel, menuKey);
}
findFirstEditableTextNode(node) {
return findFirstEditableTextNode.call(this, node);
}
toggleInlineCodeFormat(containerEl) {
toggleInlineCodeFormat.call(this, containerEl);
}
removeInlineToolbar() {
removeInlineToolbar.call(this);
}
enableInlineTextEdit(el) {
enableInlineTextEdit.call(this, el);
}
renderContent() {
renderContent.call(this);
}
bindHUDListeners(el) {
bindHUDListeners.call(this, el);
}
isInlineEditing() {
return Boolean(this.activeInlineEdit);
}
getInlineEditingElement() {
return this.activeInlineEdit ? this.activeInlineEdit.element : null;
}
finishCurrentInlineEdit() {
if (this.activeInlineEdit) {
const active = this.activeInlineEdit;
this.activeInlineEdit = null;
active.finish();
}
}
cancelCurrentInlineEdit() {
if (this.activeInlineEdit) {
const active = this.activeInlineEdit;
this.activeInlineEdit = null;
active.cancel();
}
}
showForElement(el, listContext = null, allSelected) {
if (this.activeInlineEdit && this.activeInlineEdit.element !== el) {
this.finishCurrentInlineEdit();
}
const previousPrimary = this.activeElement;
const previouslyEdited = new Set(this.allSelectedElements);
if (previousPrimary) previouslyEdited.add(previousPrimary);
this.activeElement = el;
const previousSelection = this.allSelectedElements;
this.allSelectedElements = allSelected && allSelected.length > 0 ? [...allSelected] : (el ? [el] : []);
if (selectionChanged(previousPrimary, previousSelection, el, this.allSelectedElements)) {
this.renderEpoch += 1;
this.activeScrub?.cancel();
this.closeFieldMenu();
}
for (const prev of previouslyEdited) {
if (prev === el) continue;
if (prev === previousPrimary || !this.allSelectedElements.includes(prev)) {
this.store.releaseStatePreview(prev);
}
}
if (!el && this.allSelectedElements.length === 0) {
this.hudEl.style.display = 'none';
this.closeFieldMenu();
this.removeInlineToolbar();
if (typeof document !== 'undefined') {
document.querySelectorAll?.('[data-ajeito-editing-base]').forEach((node) => {
node.removeAttribute('data-ajeito-editing-base');
});
}
return;
}
const primary = el || this.allSelectedElements[0];
const rec = this.store.ensureRecord(primary, listContext);
if (detectCssModuleClass(rec.originalClasses).isExistingModule) {
this.devModeFormat = 'css-modules';
}
this.applyContextualSections(primary, rec);
this.hudEl.style.display = 'flex';
this.hudEl.style.flexDirection = 'column';
this.renderContent();
}
captureEditContext(el, record) {
return captureEditTargets(
el,
this.allSelectedElements,
this.renderEpoch,
record.behaviorContext?.activeStateTarget || 'default'
);
}
resolveEditStateTarget(ctx) {
return (ctx.stateTarget) || 'default';
}
applyEdit(ctx, prop, val, options) {
const stateTarget = options?.stateTarget ?? this.resolveEditStateTarget(ctx);
applyStyleToTargets(
ctx.targets,
prop,
val,
{ ...options, stateTarget },
(target, p, v, o) => this.store.recordStyleChange(target, p, v, o)
);
}
resetEditToOriginal(ctx, prop) {
const stateTarget = this.resolveEditStateTarget(ctx);
for (const target of ctx.targets) {
if (!isEditableTarget(target)) continue;
if (stateTarget !== 'default') {
this.store.removeStateStyleOverride(target, prop, stateTarget);
continue;
}
const record = this.store.getRecordForElement(target);
const diff = record?.cascadeDiffs?.default?.[prop] || record?.styleDiff?.[prop];
if (!diff || diff.isPreloaded || typeof diff.before !== 'string') continue;
this.store.recordStyleChange(target, prop, diff.before, { stateTarget: 'default' });
}
}
refresh() {
if (!this.activeElement) return;
this.renderContent();
}
reposition() {
if (!this.activeElement || this.hudEl.style.display === 'none') return;
const viewport = window.visualViewport;
const vw = viewport?.width || window.innerWidth;
const vh = viewport?.height || window.innerHeight;
const minX = (viewport?.offsetLeft || 0) + 8;
const minY = (viewport?.offsetTop || 0) + 8;
const bottom = minY + vh - 124;
const compact = vw < 680;
this.hudEl.style.width = `${Math.min(320, vw - 16)}px`;
this.hudEl.style.maxHeight = `${Math.max(80, bottom - minY)}px`;
const hud = this.hudEl.getBoundingClientRect();
const target = this.activeElement.getBoundingClientRect();
const maxX = minX + vw - hud.width - 16;
const maxY = bottom - hud.height;
const naturalX = target.right + 12 <= maxX ? target.right + 12 : target.left - hud.width - 12;
const x = compact ? maxX : this.userDraggedPosition?.x ?? (naturalX >= minX ? naturalX : maxX);
const y = compact ? maxY : this.userDraggedPosition?.y ?? target.top;
const left = Math.max(minX, Math.min(maxX, x));
const top = Math.max(minY, Math.min(maxY, y));
this.hudEl.style.left = `${Math.round(left)}px`;
this.hudEl.style.top = `${Math.round(top)}px`;
}
}
function escapeHtmlLabel(value) {
return String(value ?? '')
.replace(/&/g, '&amp;')
.replace(/</g, '&lt;')
.replace(/>/g, '&gt;')
.replace(/"/g, '&quot;')
.replace(/'/g, '&#39;');
}
const MAX_INSTANCE_OUTLINES = 120;
class InstanceOutlines {
layer;
elements = [];
boxes = [];
constructor(layer) {
this.layer = layer;
}
setElements(elements) {
this.elements = elements.slice(0, 500);
this.sync();
}
getElements() {
return this.elements;
}
sync() {
const vw = typeof window !== 'undefined' ? window.innerWidth : 0;
const vh = typeof window !== 'undefined' ? window.innerHeight : 0;
let used = 0;
for (const el of this.elements) {
if (used >= MAX_INSTANCE_OUTLINES) break;
if (!el || el.isConnected === false || typeof el.getBoundingClientRect !== 'function') continue;
const r = el.getBoundingClientRect();
if (r.width <= 0 && r.height <= 0) continue;
if (vw && vh && (r.bottom < 0 || r.right < 0 || r.top > vh || r.left > vw)) continue;
const box = this.boxAt(used++);
box.style.display = 'block';
box.style.top = `${r.top}px`;
box.style.left = `${r.left}px`;
box.style.width = `${r.width}px`;
box.style.height = `${r.height}px`;
}
for (let i = used; i < this.boxes.length; i++) this.boxes[i].style.display = 'none';
}
boxAt(i) {
let box = this.boxes[i];
if (!box) {
box = document.createElement('div');
box.className = 'ajeito-instance-outline';
box.setAttribute('aria-hidden', 'true');
this.layer.appendChild(box);
this.boxes[i] = box;
}
return box;
}
}
class SelectionOverlay {
overlayLayer;
store;
onAfterResize;
onSelectAncestor;
hoverBox;
hoverBadge;
selectBox;
selectBadge;
selectBadgeContent;
moveGrip;
dimPill;
multiBadge;
secondarySelectBoxes = [];
instanceOutlines;
currentHovered = null;
currentSelected = null;
currentSelectedList = [];
rafId = null;
isResizing = false;
resizeTarget = null;
resizeDir = null;
startX = 0;
startY = 0;
startWidth = 0;
startHeight = 0;
contentBoxExtraW = 0;
contentBoxExtraH = 0;
lastRecordedRatioLock = false;
isAspectRatioLocked = false;
initialAspectRatio = 1;
startMarginLeft = 0;
startMarginTop = 0;
startLeft = 0;
startTop = 0;
isPositionedAbsolute = false;
hasExplicitLeft = false;
hasExplicitTop = false;
isGridParent = false;
gridColCount = 1;
gridColTrackWidth = 0;
gridColGap = 0;
gridRowCount = 1;
gridRowTrackHeight = 0;
gridRowGap = 0;
activeAnchorCompX = 0;
activeAnchorCompY = 0;
activeColSpan = 1;
activeRowSpan = 1;
activeResponsiveWarning = null;
constructor(overlayLayer, store, onAfterResize, onSelectAncestor, onMoveStart) {
this.overlayLayer = overlayLayer;
this.store = store;
this.onAfterResize = onAfterResize;
this.onSelectAncestor = onSelectAncestor;
this.instanceOutlines = new InstanceOutlines(overlayLayer);
this.hoverBox = document.createElement('div');
this.hoverBox.className = 'ajeito-hover-box';
this.hoverBadge = document.createElement('div');
this.hoverBadge.className = 'ajeito-hover-badge';
this.hoverBox.appendChild(this.hoverBadge);
this.overlayLayer.appendChild(this.hoverBox);
this.selectBox = document.createElement('div');
this.selectBox.className = 'ajeito-select-box';
this.selectBadge = document.createElement('div');
this.selectBadge.className = 'ajeito-select-badge';
this.selectBadgeContent = document.createElement('span');
this.selectBadgeContent.style.display = 'contents';
this.moveGrip = document.createElement('span');
this.moveGrip.className = 'ajeito-select-badge-btn ajeito-move-grip';
this.moveGrip.title = 'Arraste para mover o elemento';
this.moveGrip.innerHTML = `${AjeitoIcons.hand(16)}<span>Mover</span>`;
if (onMoveStart) {
this.moveGrip.addEventListener('pointerdown', (event) => {
if (!event.isPrimary || event.button !== 0) return;
event.preventDefault();
event.stopPropagation();
onMoveStart(event);
});
}
this.selectBadge.append(this.moveGrip, this.selectBadgeContent);
this.selectBox.appendChild(this.selectBadge);
this.dimPill = document.createElement('div');
this.dimPill.className = 'ajeito-dim-pill';
this.selectBox.appendChild(this.dimPill);
const directions = ['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w'];
for (const dir of directions) {
const handle = document.createElement('div');
handle.className = `ajeito-handle ajeito-handle--${dir}`;
handle.dataset.dir = dir;
bindDragStart(handle, (e) => this.startResizeDrag(e, dir));
this.selectBox.appendChild(handle);
}
this.overlayLayer.appendChild(this.selectBox);
this.multiBadge = document.createElement('div');
this.multiBadge.className = 'ajeito-multi-badge';
this.multiBadge.style.display = 'none';
this.overlayLayer.appendChild(this.multiBadge);
const syncBound = () => this.scheduleSync();
window.addEventListener('scroll', syncBound, true);
window.addEventListener('resize', syncBound, true);
}
setHoveredElement(el) {
if (this.isResizing) return;
this.currentHovered = el && el !== this.currentSelected && !this.currentSelectedList.includes(el) ? el : null;
this.scheduleSync();
}
setSelectedElement(el, allSelected) {
this.currentSelected = el;
this.currentSelectedList = allSelected && allSelected.length > 0 ? [...allSelected] : (el ? [el] : []);
if (this.currentHovered && this.currentSelectedList.includes(this.currentHovered)) {
this.currentHovered = null;
}
this.scheduleSync();
}
setSelectedElements(allSelected, primary = null) {
this.currentSelectedList = [...allSelected];
this.currentSelected = primary || allSelected[allSelected.length - 1] || null;
if (this.currentHovered && this.currentSelectedList.includes(this.currentHovered)) {
this.currentHovered = null;
}
this.scheduleSync();
}
setPageInstances(others) {
this.instanceOutlines.setElements(others);
}
toggleAspectRatioLock() {
this.isAspectRatioLocked = !this.isAspectRatioLocked;
if (this.currentSelected) {
this.store.recordAspectRatioLocked(this.currentSelected, this.isAspectRatioLocked);
}
this.scheduleSync();
return this.isAspectRatioLocked;
}
setAspectRatioLocked(locked) {
this.isAspectRatioLocked = locked;
if (this.currentSelected) {
this.store.recordAspectRatioLocked(this.currentSelected, locked);
}
this.scheduleSync();
}
isAspectLocked() {
return this.isAspectRatioLocked;
}
scheduleSync() {
if (this.rafId !== null) return;
this.rafId = requestAnimationFrame(() => {
this.rafId = null;
this.renderBoxes();
});
}
renderBoxes() {
this.instanceOutlines.sync();
if (this.currentHovered && document.body.contains(this.currentHovered)) {
const rect = this.currentHovered.getBoundingClientRect();
this.hoverBox.style.display = 'block';
this.hoverBox.style.top = `${rect.top}px`;
this.hoverBox.style.left = `${rect.left}px`;
this.hoverBox.style.width = `${rect.width}px`;
this.hoverBox.style.height = `${rect.height}px`;
const stack = extractComponentStack(this.currentHovered, 1);
const topFrame = stack[0];
const hoverBehavior = detectComponentBehaviors(this.currentHovered);
const hoverBehaviorIcon = hoverBehavior.hasBehaviors ? ` ${AjeitoIcons.zap(11)}` : '';
const label = topFrame
? `${escapeHtmlLabel(topFrame.componentName)} &lt;${this.currentHovered.tagName.toLowerCase()}&gt;${hoverBehaviorIcon}`
: `&lt;${this.currentHovered.tagName.toLowerCase()}&gt;${hoverBehaviorIcon}`;
this.hoverBadge.innerHTML = label;
} else {
this.hoverBox.style.display = 'none';
}
if (this.currentSelected && document.body.contains(this.currentSelected)) {
const rect = this.currentSelected.getBoundingClientRect();
this.selectBox.style.display = 'block';
this.selectBox.style.top = `${rect.top}px`;
this.selectBox.style.left = `${rect.left}px`;
this.selectBox.style.width = `${rect.width}px`;
this.selectBox.style.height = `${rect.height}px`;
this.selectBox.style.setProperty('--ajeito-handle-hit-x', `${Math.max(1, rect.width / 2 - 1)}px`);
this.selectBox.style.setProperty('--ajeito-handle-hit-y', `${Math.max(1, rect.height / 2 - 1)}px`);
const stack = extractComponentStack(this.currentSelected, 2);
const primary = stack[0] || {
componentName: `<${this.currentSelected.tagName.toLowerCase()}>`,
atomicRole: 'atom',
fileName: null,
};
const roleLabels = {
atom: 'Átomo',
molecule: 'Molécula',
organism: 'Organismo',
page: 'Página',
};
const roleText = roleLabels[primary.atomicRole] || 'Elemento';
const rec = this.store.getRecordForElement(this.currentSelected);
const isComponentScope =
rec?.targetScope === 'component-definition' || rec?.targetScope === 'design-system-and-docs';
this.selectBox.classList.toggle('ajeito-select-box--component', isComponentScope);
this.selectBox.classList.toggle('ajeito-select-box--instance', !isComponentScope);
const scopeLabel =
rec?.targetScope === 'component-definition'
? 'Componente'
: rec?.targetScope === 'design-system-and-docs'
? 'Design system'
: 'Esta tela';
this.selectBadge.title = `${roleText} · ${scopeLabel}`;
this.dimPill.classList.toggle('ajeito-dim-pill--component', isComponentScope);
const behaviorInfo = rec?.behaviorContext;
const behaviorPill = behaviorInfo?.hasBehaviors
? `<span class="ajeito-behavior-pill" title="${escapeHtmlLabel(
`${behaviorInfo.types.includes('clickable') ? 'Interativo' : 'Comportamento'}: ${behaviorInfo.types.join(', ')}${
behaviorInfo.detectedStates.length > 0 ? ` (${behaviorInfo.detectedStates.join(', ')})` : ''
}${behaviorInfo.activeStateTarget !== 'default' ? ` · editando ${behaviorInfo.activeStateTarget}` : ''}`
)}">${AjeitoIcons.zap(10)}</span>`
: '';
const parentEl = this.currentSelected.parentElement;
const parentTag = parentEl ? parentEl.tagName.toLowerCase() : '';
const parentBtnHtml =
parentEl && parentEl !== document.body && parentEl !== document.documentElement
? `<button type="button" class="ajeito-select-badge-btn" id="ajeito-badge-parent" aria-label="Selecionar pai (${parentTag})" title="Selecionar pai (${parentTag})">${AjeitoIcons.cornerLeftUp(12)}</button>`
: '';
const rscPill = primary.isServerComponent
? `<span class="ajeito-rsc-pill ajeito-rsc-pill--server" title="${String(primary.rscReason || 'React Server Component (RSC)').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`)}">RSC</span>`
: '';
this.moveGrip.hidden = this.currentSelectedList.length > 1 || !parentEl || parentEl === document.body;
this.selectBadgeContent.innerHTML = `
        <span class="ajeito-select-badge-name">${escapeHtmlLabel(primary.componentName)}</span>
        ${rscPill}
        ${behaviorPill}
        ${parentBtnHtml}
      `;
if (parentBtnHtml) {
this.selectBadge.querySelector('#ajeito-badge-parent')?.addEventListener('click', (e) => {
e.stopPropagation();
e.preventDefault();
if (parentEl && this.onSelectAncestor) {
this.onSelectAncestor(parentEl);
}
});
}
this.selectBadge.style.top = rect.top < 28 ? '4px' : '-24px';
this.selectBadge.classList.toggle('ajeito-select-badge--above', rect.top >= 54);
const widthPx = Math.round(rect.width);
const heightPx = Math.round(rect.height);
let gridBadge = '';
if (this.isGridParent && this.gridColCount > 1) {
const spanText = this.activeColSpan >= this.gridColCount ? 'full' : `${this.activeColSpan}`;
gridBadge = `<span class="ajeito-dim-badge" title="CSS Grid: ${this.gridColCount} colunas">${AjeitoIcons.grid(10)} col-${spanText}/${this.gridColCount}</span>`;
}
let guardBadge = '';
if (this.activeResponsiveWarning) {
guardBadge = `<span class="ajeito-dim-badge" data-tone="warning" title="Guarda responsiva: largura acima de 340px adaptada">${this.activeResponsiveWarning}</span>`;
} else if (primary.atomicRole !== 'atom' && (this.isResizing || rec?.geometryDiff?.height?.responsiveGuard)) {
guardBadge = `<span class="ajeito-dim-badge" title="Guarda de altura: usa min-height">min-h</span>`;
}
let anchorBadge = '';
if (this.isResizing && (this.activeAnchorCompX !== 0 || this.activeAnchorCompY !== 0)) {
const axes =
this.activeAnchorCompX !== 0 && this.activeAnchorCompY !== 0
? 'ON'
: this.activeAnchorCompX !== 0
? 'O'
: 'N';
anchorBadge = `<span class="ajeito-dim-badge" data-tone="muted" title="Âncora compensada (O = oeste, N = norte)">${AjeitoIcons.anchor(10)} ${axes}</span>`;
}
let nudgeBadge = '';
const nudge = rec?.geometryDiff?.nudgeOffset;
if (nudge) {
if (nudge.layoutTranslation === 'auto-margin') {
nudgeBadge = `<span class="ajeito-dim-badge" data-tone="component" title="Nudge vira margem automática: ${nudge.suggestedCss}">${nudge.suggestedCss}</span>`;
} else if (nudge.layoutTranslation === 'gap') {
nudgeBadge = `<span class="ajeito-dim-badge" data-tone="accent" title="Nudge vira gap no container pai: ${nudge.suggestedCss}">${nudge.suggestedCss}</span>`;
} else if (nudge.suggestedCss) {
nudgeBadge = `<span class="ajeito-dim-badge" title="Nudge de margem: ${nudge.suggestedCss}">${nudge.suggestedCss}</span>`;
}
}
const lockIcon = this.isAspectRatioLocked ? AjeitoIcons.lock(10) : AjeitoIcons.unlock(10);
const lockTitle = this.isAspectRatioLocked ? 'Destravar proporção' : 'Travar proporção (Shift)';
const lockBtnClass = `ajeito-ratio-lock-btn ${
this.isAspectRatioLocked ? 'ajeito-ratio-lock-btn--active' : ''
}`;
const lockButtonHtml = `<button type="button" class="${lockBtnClass}" id="ajeito-btn-ratio-lock" aria-label="${lockTitle}" aria-pressed="${this.isAspectRatioLocked}" title="${lockTitle}">${lockIcon}</button>`;
this.dimPill.innerHTML = `<span class="ajeito-dim-value"><span>${widthPx} × ${heightPx}</span>${lockButtonHtml}</span>${gridBadge}${guardBadge}${anchorBadge}${nudgeBadge}`;
this.dimPill.querySelector('#ajeito-btn-ratio-lock')?.addEventListener('click', (ev) => {
ev.stopPropagation();
ev.preventDefault();
this.toggleAspectRatioLock();
});
} else {
this.selectBox.style.display = 'none';
}
const isMulti = this.currentSelectedList.length > 1;
if (isMulti) {
const validSecondary = this.currentSelectedList.filter(
(el) => el !== this.currentSelected && document.body.contains(el)
);
while (this.secondarySelectBoxes.length < validSecondary.length) {
const box = document.createElement('div');
box.className = 'ajeito-select-box ajeito-select-box--secondary';
const badge = document.createElement('div');
badge.className = 'ajeito-select-badge';
box.appendChild(badge);
this.overlayLayer.appendChild(box);
this.secondarySelectBoxes.push(box);
}
validSecondary.forEach((secEl, idx) => {
const secBox = this.secondarySelectBoxes[idx];
const secRect = secEl.getBoundingClientRect();
secBox.style.display = 'block';
secBox.style.top = `${secRect.top}px`;
secBox.style.left = `${secRect.left}px`;
secBox.style.width = `${secRect.width}px`;
secBox.style.height = `${secRect.height}px`;
const badge = secBox.querySelector('.ajeito-select-badge');
if (badge) {
badge.textContent = `<${secEl.tagName.toLowerCase()}>`;
}
});
for (let i = validSecondary.length; i < this.secondarySelectBoxes.length; i++) {
this.secondarySelectBoxes[i].style.display = 'none';
}
const allValid = this.currentSelectedList.filter((el) => document.body.contains(el));
if (allValid.length > 1) {
let minTop = Infinity;
let minLeft = Infinity;
for (const el of allValid) {
const r = el.getBoundingClientRect();
if (r.top < minTop) minTop = r.top;
if (r.left < minLeft) minLeft = r.left;
}
this.multiBadge.style.display = 'inline-flex';
this.multiBadge.style.top = `${Math.max(8, minTop - 28)}px`;
this.multiBadge.style.left = `${Math.max(8, minLeft)}px`;
this.multiBadge.innerHTML = `${AjeitoIcons.layers(12)} Multi-seleção: ${allValid.length} elementos`;
} else {
this.multiBadge.style.display = 'none';
}
} else {
for (const box of this.secondarySelectBoxes) {
box.style.display = 'none';
}
this.multiBadge.style.display = 'none';
}
}
startResizeDrag(e, dir) {
if (!this.currentSelected || this.isResizing) return;
e.preventDefault();
e.stopPropagation();
this.startX = e.clientX;
this.startY = e.clientY;
this.prepareResize(this.currentSelected, dir);
listenForDrag(e.pointerId, (moveEvt) => this.handleResizeMove(moveEvt), () => this.finishResize());
}
resizeDimension(el, dimension, value) {
if (this.isResizing || !Number.isFinite(value) || value < 0 || el.isConnected === false) return;
this.startX = 0;
this.startY = 0;
this.prepareResize(el, dimension === 'width' ? 'e' : 's');
this.handleResizeMove({
clientX: dimension === 'width' ? value - this.startWidth : 0,
clientY: dimension === 'height' ? value - this.startHeight : 0,
altKey: false,
shiftKey: false,
}, true);
this.finishResize();
}
finishResize() {
const resized = this.resizeTarget;
this.isResizing = false;
this.resizeDir = null;
this.resizeTarget = null;
if (resized) this.onAfterResize?.(resized);
}
prepareResize(el, dir) {
this.isResizing = true;
this.resizeDir = dir;
this.resizeTarget = el;
const rect = el.getBoundingClientRect();
this.startWidth = rect.width;
this.startHeight = rect.height;
this.initialAspectRatio =
rect.width > 0 && rect.height > 0 ? rect.width / rect.height : 1;
const computed = window.getComputedStyle(el);
const px = (v) => parseFloat(v || '0') || 0;
if (computed.boxSizing === 'content-box') {
this.contentBoxExtraW =
px(computed.paddingLeft) + px(computed.paddingRight) + px(computed.borderLeftWidth) + px(computed.borderRightWidth);
this.contentBoxExtraH =
px(computed.paddingTop) + px(computed.paddingBottom) + px(computed.borderTopWidth) + px(computed.borderBottomWidth);
} else {
this.contentBoxExtraW = 0;
this.contentBoxExtraH = 0;
}
this.lastRecordedRatioLock = false;
this.startMarginLeft =parseFloat(computed.marginLeft || '0') || 0;
this.startMarginTop = parseFloat(computed.marginTop || '0') || 0;
this.startLeft = parseFloat(computed.left || '0') || 0;
this.startTop = parseFloat(computed.top || '0') || 0;
this.isPositionedAbsolute =
computed.position === 'absolute' || computed.position === 'fixed';
this.hasExplicitLeft = computed.left !== 'auto';
this.hasExplicitTop = computed.top !== 'auto';
this.activeAnchorCompX = 0;
this.activeAnchorCompY = 0;
this.activeResponsiveWarning = null;
const parent = el.parentElement;
const parentComputed = parent ? window.getComputedStyle(parent) : null;
this.isGridParent = parentComputed ? parentComputed.display.includes('grid') : false;
if (this.isGridParent && parentComputed && parent) {
const templateCols = parentComputed.gridTemplateColumns;
const colTracks = templateCols ? templateCols.split(/\s+/).filter(Boolean) : [];
this.gridColCount = Math.max(1, colTracks.length);
this.gridColGap =
parseFloat(parentComputed.columnGap || parentComputed.gap || '0') || 0;
const parentWidth = parent.getBoundingClientRect().width;
const parsedColTrack = colTracks[0] ? parseFloat(colTracks[0]) : 0;
this.gridColTrackWidth =
parsedColTrack > 0
? parsedColTrack
: (parentWidth - this.gridColGap * (this.gridColCount - 1)) / this.gridColCount;
const templateRows = parentComputed.gridTemplateRows;
const rowTracks = templateRows ? templateRows.split(/\s+/).filter(Boolean) : [];
this.gridRowCount = Math.max(1, rowTracks.length);
this.gridRowGap =
parseFloat(parentComputed.rowGap || parentComputed.gap || '0') || 0;
const parsedRowTrack = rowTracks[0] ? parseFloat(rowTracks[0]) : 0;
this.gridRowTrackHeight = parsedRowTrack > 0 ? parsedRowTrack : 40;
} else {
this.gridColCount = 1;
this.gridRowCount = 1;
}
}
handleResizeMove(e, fromField = false) {
const el = this.resizeTarget;
if (!this.isResizing || !el || !this.resizeDir || el.isConnected === false) return;
const dx = e.clientX - this.startX;
const dy = e.clientY - this.startY;
const isShiftHeld = e.shiftKey;
const isAltHeld = e.altKey;
const isExactFidelity = this.store.getDesignFidelity() === 'exact-pixel';
const isExactMode = isAltHeld || isExactFidelity;
const isProportional = !fromField && (this.isAspectRatioLocked || isShiftHeld);
const snapValue = (raw) => {
const clamped = Math.max(16, Math.round(raw));
if (isExactMode) return clamped;
return Math.max(16, Math.round(clamped / 4) * 4);
};
const affectsWidth = ['e', 'ne', 'se', 'w', 'nw', 'sw'].includes(this.resizeDir);
const affectsHeight = ['s', 'se', 'sw', 'n', 'ne', 'nw'].includes(this.resizeDir);
const isCorner = ['nw', 'ne', 'se', 'sw'].includes(this.resizeDir);
const signX = this.resizeDir.includes('w') ? -1 : 1;
const signY = this.resizeDir.includes('n') ? -1 : 1;
let targetW = this.startWidth;
let targetH = this.startHeight;
if (isProportional !== this.lastRecordedRatioLock) {
this.store.recordAspectRatioLocked(el, isProportional);
this.lastRecordedRatioLock = isProportional;
}
if (isProportional) {
if (isCorner) {
const rawDeltaX = dx * signX;
const rawDeltaY = dy * signY;
if (Math.abs(rawDeltaX) >= Math.abs(rawDeltaY * this.initialAspectRatio)) {
targetW = snapValue(this.startWidth + rawDeltaX);
targetH = snapValue(targetW / this.initialAspectRatio);
} else {
targetH = snapValue(this.startHeight + rawDeltaY);
targetW = snapValue(targetH * this.initialAspectRatio);
}
} else if (affectsWidth) {
targetW = snapValue(this.startWidth + dx * signX);
targetH = snapValue(targetW / this.initialAspectRatio);
} else if (affectsHeight) {
targetH = snapValue(this.startHeight + dy * signY);
targetW = snapValue(targetH * this.initialAspectRatio);
}
} else {
if (affectsWidth) {
targetW = snapValue(this.startWidth + dx * signX);
}
if (affectsHeight) {
targetH = snapValue(this.startHeight + dy * signY);
}
}
const maxSafeViewportW = Math.max(200, window.innerWidth - 16);
if (targetW > maxSafeViewportW) {
targetW = maxSafeViewportW;
if (isProportional) targetH = snapValue(targetW / this.initialAspectRatio);
}
targetH = Math.max(16, targetH);
const stack = extractComponentStack(el, 1);
const primaryRole = stack[0]?.atomicRole || 'atom';
this.activeResponsiveWarning = null;
if (targetW > 340 && primaryRole !== 'atom') {
this.activeResponsiveWarning = 'max-w guard';
}
const cssWidth = Math.max(0, targetW - this.contentBoxExtraW);
const cssHeight = Math.max(0, targetH - this.contentBoxExtraH);
let widthHandledByGrid = false;
let heightHandledByGrid = false;
if (fromField && this.isGridParent && this.gridRowCount > 1 && !isExactMode && affectsHeight) {
const effectiveTrack = Math.max(20, this.gridRowTrackHeight + this.gridRowGap);
const span = Math.min(this.gridRowCount, Math.max(1, Math.round((targetH + this.gridRowGap / 2) / effectiveTrack)));
this.store.recordGridSpan(el, 'row', span, this.gridRowCount, { exactValueRequested: false });
el.style.height = '';
heightHandledByGrid = true;
} else if (this.isGridParent && this.gridColCount > 1 && !isExactMode && affectsWidth) {
widthHandledByGrid = true;
const effectiveTrack = Math.max(20, this.gridColTrackWidth + this.gridColGap);
const spanCols = Math.min(
this.gridColCount,
Math.max(1, Math.round((targetW + this.gridColGap / 2) / effectiveTrack))
);
this.activeColSpan = spanCols;
this.store.recordGridSpan(el, 'column', spanCols, this.gridColCount, {
exactValueRequested: false,
});
el.style.width = '';
if (affectsHeight || isProportional) {
if (this.gridRowCount > 1) {
const effectiveRowTrack = Math.max(20, this.gridRowTrackHeight + this.gridRowGap);
const spanRows = Math.min(
this.gridRowCount,
Math.max(1, Math.round((targetH + this.gridRowGap / 2) / effectiveRowTrack))
);
this.activeRowSpan = spanRows;
this.store.recordGridSpan(el, 'row', spanRows, this.gridRowCount, {
exactValueRequested: false,
});
el.style.height = '';
heightHandledByGrid = true;
} else {
const heightProp = primaryRole === 'atom' ? 'height' : 'minHeight';
this.store.recordStyleChange(el, heightProp, `${cssHeight}px`, {
actionType: 'resized',
exactValueRequested: isExactMode,
});
}
}
} else {
if (affectsWidth || isProportional) {
this.store.recordStyleChange(el, 'width', `${cssWidth}px`, {
actionType: 'resized',
exactValueRequested: isExactMode,
});
}
if (affectsHeight || isProportional) {
const heightProp = primaryRole === 'atom' ? 'height' : 'minHeight';
this.store.recordStyleChange(el, heightProp, `${cssHeight}px`, {
actionType: 'resized',
exactValueRequested: isExactMode,
});
}
}
const compensatedAxes = [];
let deltaXCompensation = 0;
let deltaYCompensation = 0;
if (this.resizeDir.includes('w') && !widthHandledByGrid) {
const deltaW = targetW - this.startWidth;
deltaXCompensation = -deltaW;
compensatedAxes.push('west');
if (this.isPositionedAbsolute && this.hasExplicitLeft) {
const nextLeft = Math.round(this.startLeft - deltaW);
this.store.recordStyleChange(el, 'left', `${nextLeft}px`, {
actionType: 'resized',
exactValueRequested: isExactMode,
anchorCompensated: true,
});
} else {
const nextMarginLeft = Math.round(this.startMarginLeft - deltaW);
this.store.recordStyleChange(el, 'marginLeft', `${nextMarginLeft}px`, {
actionType: 'resized',
exactValueRequested: isExactMode,
anchorCompensated: true,
});
}
}
if (this.resizeDir.includes('n') && !heightHandledByGrid) {
const deltaH = targetH - this.startHeight;
deltaYCompensation = -deltaH;
compensatedAxes.push('north');
if (this.isPositionedAbsolute && this.hasExplicitTop) {
const nextTop = Math.round(this.startTop - deltaH);
this.store.recordStyleChange(el, 'top', `${nextTop}px`, {
actionType: 'resized',
exactValueRequested: isExactMode,
anchorCompensated: true,
});
} else {
const nextMarginTop = Math.round(this.startMarginTop - deltaH);
this.store.recordStyleChange(el, 'marginTop', `${nextMarginTop}px`, {
actionType: 'resized',
exactValueRequested: isExactMode,
anchorCompensated: true,
});
}
}
if (compensatedAxes.length > 0) {
const method =
this.isPositionedAbsolute && (this.hasExplicitLeft || this.hasExplicitTop)
? 'position'
: 'margin';
this.store.recordAnchorCompensation(
el,
deltaXCompensation,
deltaYCompensation,
compensatedAxes,
method
);
this.activeAnchorCompX = deltaXCompensation;
this.activeAnchorCompY = deltaYCompensation;
}
this.scheduleSync();
}
}
const BASE_STYLES = `
:host{color-scheme:dark;--ajeito-bg-surface:#1e1e1e;--ajeito-bg-elevated:#2b2b2b;--ajeito-bg-control:#2a2a2a;--ajeito-bg-hover:rgba(255,255,255,0.06);--ajeito-bg-pressed:rgba(255,255,255,0.10);--ajeito-bg-active:#3a3a3a;--ajeito-border-subtle:rgba(255,255,255,0.08);--ajeito-border-default:rgba(255,255,255,0.12);--ajeito-border-focus:#3b82f6;--ajeito-text-primary:#f2f2f2;--ajeito-text-secondary:#b3b3b3;--ajeito-text-tertiary:#8c8c8c;--ajeito-text-disabled:#5c5c5c;--ajeito-text-on-accent:#ffffff;--ajeito-accent:#3b82f6;--ajeito-accent-hover:#2f6fe0;--ajeito-accent-soft:rgba(59,130,246,0.16);--ajeito-accent-primary:var(--ajeito-accent);--ajeito-accent-glow:#60a5fa;--ajeito-selection:rgba(59,130,246,0.4);--ajeito-component:#a78bfa;--ajeito-component-soft:rgba(167,139,250,0.16);--ajeito-component-solid:#7c3aed;--ajeito-success:#22c55e;--ajeito-success-soft:rgba(34,197,94,0.14);--ajeito-warning:#f59e0b;--ajeito-warning-soft:rgba(245,158,11,0.14);--ajeito-warning-solid:#b45309;--ajeito-danger:#ef4444;--ajeito-danger-soft:rgba(239,68,68,0.14);--ajeito-danger-text:#f87171;--ajeito-measure:#f43f5e;--ajeito-measure-soft:rgba(244,63,94,0.06);--ajeito-spacing-guide:#ec4899;--ajeito-spacing-guide-soft:rgba(236,72,153,0.2);--ajeito-handle-fill:#ffffff;--ajeito-atom-bg:rgba(96,165,250,0.16);--ajeito-atom-fg:#60a5fa;--ajeito-molecule-bg:rgba(167,139,250,0.16);--ajeito-molecule-fg:#a78bfa;--ajeito-organism-bg:rgba(244,114,182,0.16);--ajeito-organism-fg:#f472b6;--ajeito-page-bg:rgba(52,211,153,0.16);--ajeito-page-fg:#34d399;--ajeito-font-sans:Inter,system-ui,-apple-system,'Segoe UI',Roboto,sans-serif;--ajeito-font-mono:'JetBrains Mono','SF Mono',Consolas,ui-monospace,monospace;--ajeito-text-xs:10px;--ajeito-text-sm:11px;--ajeito-text-md:12px;--ajeito-weight-regular:400;--ajeito-weight-medium:500;--ajeito-weight-strong:600;--ajeito-space-1:4px;--ajeito-space-2:8px;--ajeito-space-3:12px;--ajeito-space-4:16px;--ajeito-radius-xs:4px;--ajeito-radius-sm:6px;--ajeito-radius-md:8px;--ajeito-radius-lg:12px;--ajeito-radius-pill:9999px;--ajeito-shadow-elevation:0 8px 24px rgba(0,0,0,0.45),0 0 0 1px rgba(255,255,255,0.08);--ajeito-shadow-menu:0 4px 12px rgba(0,0,0,0.4),0 0 0 1px rgba(255,255,255,0.08);--ajeito-shadow-segment:0 1px 2px rgba(0,0,0,0.3);--ajeito-ease:cubic-bezier(0.16,1,0.3,1);--ajeito-duration-fast:120ms;--ajeito-duration:180ms;--ajeito-control-h:24px;--ajeito-toolbar-btn:32px;--ajeito-scrollbar-thumb:rgba(255,255,255,0.16);--ajeito-scrollbar-thumb-hover:rgba(255,255,255,0.3);--ajeito-z-hud:10;--ajeito-z-toolbar:20;--ajeito-z-drawer:22;--ajeito-z-overlay:25;--ajeito-z-lock:28;--ajeito-z-toast:30;font-family:var(--ajeito-font-sans);font-size:var(--ajeito-text-sm);color:var(--ajeito-text-primary);-webkit-font-smoothing:antialiased;-moz-osx-font-smoothing:grayscale;}:host,*{box-sizing:border-box;font-family:var(--ajeito-font-sans);-webkit-font-smoothing:antialiased;user-select:none;}button,input,select,textarea{font:inherit;color:inherit;letter-spacing:inherit;}input,textarea,[contenteditable]{caret-color:var(--ajeito-accent);}::selection{background:var(--ajeito-selection);color:var(--ajeito-text-primary);}*{scrollbar-width:thin;scrollbar-color:var(--ajeito-scrollbar-thumb) transparent;}*::-webkit-scrollbar{width:4px;height:4px;}*::-webkit-scrollbar-track,*::-webkit-scrollbar-corner{background:transparent;}*::-webkit-scrollbar-thumb{background:var(--ajeito-scrollbar-thumb);border-radius:var(--ajeito-radius-pill);}*::-webkit-scrollbar-thumb:hover{background:var(--ajeito-scrollbar-thumb-hover);}button:focus-visible,input:focus-visible,select:focus-visible,textarea:focus-visible,a:focus-visible,[role="button"]:focus-visible,[tabindex]:focus-visible{outline:2px solid var(--ajeito-border-focus);outline-offset:1px;}:focus:not(:focus-visible){outline:none;}.ajeito-field input:focus-visible,.ajeito-scrubber-field input:focus-visible,.ajeito-field-input:focus-visible,.ajeito-num-input:focus-visible,.ajeito-notes-input:focus-visible,.ajeito-layers-search-input:focus-visible{outline:none;}@media (prefers-reduced-motion:reduce){*,*::before,*::after{animation-duration:0.01ms !important;animation-iteration-count:1 !important;transition-duration:0.01ms !important;}}.ajeito-overlay-layer,.ajeito-ui-layer{position:fixed;inset:0;pointer-events:none;}.ajeito-icon-btn{display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;width:var(--ajeito-control-h);height:var(--ajeito-control-h);padding:0;background:transparent;border:none;border-radius:var(--ajeito-radius-sm);color:var(--ajeito-text-secondary);cursor:pointer;transition:background-color var(--ajeito-duration-fast) var(--ajeito-ease),color var(--ajeito-duration-fast) var(--ajeito-ease);}.ajeito-icon-btn:hover{background:var(--ajeito-bg-hover);color:var(--ajeito-text-primary);}.ajeito-icon-btn:active{background:var(--ajeito-bg-pressed);}.ajeito-icon-btn--lg{width:var(--ajeito-toolbar-btn);height:var(--ajeito-toolbar-btn);}.ajeito-icon-btn--active,.ajeito-icon-btn[aria-pressed="true"]{background:var(--ajeito-bg-active);color:var(--ajeito-text-primary);}.ajeito-icon-btn:disabled,.ajeito-icon-btn[disabled],.ajeito-icon-btn[aria-disabled="true"]{background:transparent;color:var(--ajeito-text-disabled);cursor:default;pointer-events:none;}.ajeito-btn{display:inline-flex;align-items:center;justify-content:center;gap:var(--ajeito-space-1);height:var(--ajeito-control-h);padding:0 var(--ajeito-space-2);background:transparent;color:var(--ajeito-text-primary);border:1px solid var(--ajeito-border-default);border-radius:var(--ajeito-radius-sm);font-size:var(--ajeito-text-sm);font-weight:var(--ajeito-weight-medium);line-height:1;white-space:nowrap;cursor:pointer;transition:background-color var(--ajeito-duration-fast) var(--ajeito-ease),border-color var(--ajeito-duration-fast) var(--ajeito-ease),color var(--ajeito-duration-fast) var(--ajeito-ease);}.ajeito-btn:hover{background:var(--ajeito-bg-hover);}.ajeito-btn:active{background:var(--ajeito-bg-pressed);}.ajeito-btn--lg{height:var(--ajeito-toolbar-btn);padding:0 var(--ajeito-space-3);}.ajeito-btn--primary{background:var(--ajeito-accent);color:var(--ajeito-text-on-accent);border-color:transparent;}.ajeito-btn--primary:hover,.ajeito-btn--primary:active{background:var(--ajeito-accent-hover);}.ajeito-btn--ghost{background:transparent;border-color:transparent;color:var(--ajeito-text-secondary);}.ajeito-btn--ghost:hover{background:var(--ajeito-bg-hover);color:var(--ajeito-text-primary);}.ajeito-btn--active{background:var(--ajeito-bg-active) !important;color:var(--ajeito-text-primary) !important;border-color:transparent !important;}.ajeito-btn:disabled,.ajeito-btn[disabled]{opacity:0.4;cursor:not-allowed;pointer-events:none;}.ajeito-segmented{display:grid;grid-template-columns:repeat(3,1fr);gap:2px;width:100%;padding:2px;background:var(--ajeito-bg-control);border:none;border-radius:var(--ajeito-radius-sm);}.ajeito-seg-btn{display:inline-flex;align-items:center;justify-content:center;gap:var(--ajeito-space-1);min-width:0;height:20px;padding:0 6px;background:transparent;border:none;border-radius:var(--ajeito-radius-xs);color:var(--ajeito-text-secondary);font-size:var(--ajeito-text-sm);font-weight:var(--ajeito-weight-medium);text-align:center;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;cursor:pointer;transition:background-color var(--ajeito-duration-fast) var(--ajeito-ease),color var(--ajeito-duration-fast) var(--ajeito-ease);}.ajeito-seg-btn:hover{color:var(--ajeito-text-primary);}.ajeito-field,.ajeito-scrubber-field{display:inline-flex;align-items:center;min-width:0;height:var(--ajeito-control-h);padding:0 2px 0 0;background:var(--ajeito-bg-control);border:1px solid transparent;border-radius:var(--ajeito-radius-xs);transition:border-color var(--ajeito-duration-fast) var(--ajeito-ease);}.ajeito-field:hover,.ajeito-scrubber-field:hover{border-color:var(--ajeito-border-default);}.ajeito-field:focus-within,.ajeito-field.is-dragging,.ajeito-scrubber-field:focus-within,.ajeito-scrubber-field.is-dragging,.ajeito-scrubber-field--dragging{border-color:var(--ajeito-border-focus);}.ajeito-field--full{width:100%;}.ajeito-field-prefix{display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;min-width:22px;height:100%;padding:0 2px;color:var(--ajeito-text-tertiary);font-size:var(--ajeito-text-sm);font-weight:var(--ajeito-weight-medium);cursor:ew-resize;user-select:none;transition:color var(--ajeito-duration-fast) var(--ajeito-ease);}.ajeito-field-prefix:hover,.ajeito-field.is-dragging .ajeito-field-prefix{color:var(--ajeito-text-primary);}.ajeito-field-input{flex:1;width:100%;min-width:0;height:100%;padding:0 2px;background:transparent;border:none;outline:none;color:var(--ajeito-text-primary);font-family:var(--ajeito-font-mono);font-size:var(--ajeito-text-sm);font-variant-numeric:tabular-nums;user-select:text;}.ajeito-field-suffix{flex-shrink:0;padding:0 4px 0 2px;color:var(--ajeito-text-tertiary);font-family:var(--ajeito-font-mono);font-size:var(--ajeito-text-sm);}.ajeito-field-menu-btn{display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;width:16px;height:18px;padding:0;background:transparent;border:none;border-radius:3px;color:var(--ajeito-text-tertiary);cursor:pointer;transition:background-color var(--ajeito-duration-fast) var(--ajeito-ease),color var(--ajeito-duration-fast) var(--ajeito-ease);}.ajeito-field-menu-btn:hover,.ajeito-field-menu-btn[aria-expanded="true"]{background:var(--ajeito-bg-hover);color:var(--ajeito-text-primary);}.ajeito-menu{position:fixed;z-index:var(--ajeito-z-overlay);display:flex;flex-direction:column;min-width:120px;max-height:280px;overflow-y:auto;padding:var(--ajeito-space-1);background:var(--ajeito-bg-elevated);border-radius:var(--ajeito-radius-md);box-shadow:var(--ajeito-shadow-menu);color:var(--ajeito-text-primary);font-size:var(--ajeito-text-sm);pointer-events:auto;}.ajeito-menu[hidden]{display:none;}.ajeito-menu-item{display:flex;align-items:center;gap:var(--ajeito-space-2);width:100%;height:var(--ajeito-control-h);padding:0 var(--ajeito-space-2);background:transparent;border:none;border-radius:var(--ajeito-radius-xs);color:var(--ajeito-text-primary);font-size:var(--ajeito-text-sm);font-weight:var(--ajeito-weight-regular);text-align:left;white-space:nowrap;cursor:pointer;}.ajeito-menu-item:hover,.ajeito-menu-item--focused{background:var(--ajeito-bg-hover);}.ajeito-menu-item:focus-visible{outline-offset:-2px;}.ajeito-menu-item-check{display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;width:12px;color:var(--ajeito-text-primary);visibility:hidden;}.ajeito-menu-item--current .ajeito-menu-item-check{visibility:visible;}.ajeito-menu-item--current{font-weight:var(--ajeito-weight-medium);}.ajeito-menu-item-hint{margin-left:auto;padding-left:var(--ajeito-space-3);color:var(--ajeito-text-tertiary);font-family:var(--ajeito-font-mono);font-variant-numeric:tabular-nums;}.ajeito-menu-label{padding:var(--ajeito-space-1) var(--ajeito-space-2);color:var(--ajeito-text-tertiary);font-size:var(--ajeito-text-sm);}.ajeito-menu-separator{height:1px;margin:var(--ajeito-space-1) calc(-1 * var(--ajeito-space-1));background:var(--ajeito-border-subtle);}.ajeito-badge{display:inline-flex;align-items:center;gap:3px;flex-shrink:0;height:16px;padding:0 5px;border-radius:var(--ajeito-radius-xs);background:var(--ajeito-bg-pressed);color:var(--ajeito-text-secondary);font-size:var(--ajeito-text-xs);font-weight:var(--ajeito-weight-medium);line-height:1;white-space:nowrap;}.ajeito-badge--neutral{background:var(--ajeito-bg-pressed);color:var(--ajeito-text-secondary);}.ajeito-badge--accent{background:var(--ajeito-accent-soft);color:var(--ajeito-accent-glow);}.ajeito-badge--component{background:var(--ajeito-component-soft);color:var(--ajeito-component);}.ajeito-badge--success{background:var(--ajeito-success-soft);color:var(--ajeito-success);}.ajeito-badge--warning{background:var(--ajeito-warning-soft);color:var(--ajeito-warning);}.ajeito-badge--danger{background:var(--ajeito-danger-soft);color:var(--ajeito-danger-text);}.ajeito-badge--mono{font-family:var(--ajeito-font-mono);font-variant-numeric:tabular-nums;}.ajeito-divider{flex-shrink:0;align-self:center;width:1px;height:16px;margin:0 var(--ajeito-space-1);background:var(--ajeito-border-subtle);}.ajeito-kbd,.ajeito-mini-kbd{display:inline-flex;align-items:center;justify-content:center;min-width:16px;height:16px;padding:0 4px;background:var(--ajeito-bg-pressed);border:none;border-radius:var(--ajeito-radius-xs);color:var(--ajeito-text-secondary);font-family:var(--ajeito-font-mono);font-size:var(--ajeito-text-xs);font-weight:var(--ajeito-weight-medium);line-height:1;}`;
const OVERLAYS_HUD_STYLES = `
.ajeito-hover-box{position:fixed;pointer-events:none;border:1px solid var(--ajeito-accent);background:transparent;border-radius:0;display:none;}.ajeito-hover-badge{position:absolute;top:-20px;left:-1px;display:inline-flex;align-items:center;gap:var(--ajeito-space-1);height:18px;padding:0 6px;background:var(--ajeito-bg-elevated);color:var(--ajeito-text-secondary);font-size:var(--ajeito-text-sm);font-weight:var(--ajeito-weight-medium);border-radius:var(--ajeito-radius-xs);box-shadow:var(--ajeito-shadow-menu);white-space:nowrap;}.ajeito-select-box{--ajeito-select-color:var(--ajeito-accent);--ajeito-select-badge-bg:var(--ajeito-accent-hover);position:fixed;pointer-events:none;border:1.5px solid var(--ajeito-select-color);background:transparent;display:none;transition:border-color var(--ajeito-duration-fast) var(--ajeito-ease);}.ajeito-select-box--component{--ajeito-select-color:var(--ajeito-component);--ajeito-select-badge-bg:var(--ajeito-component-solid);border-color:var(--ajeito-component) !important;background:transparent !important;}.ajeito-select-box--instance{border-color:var(--ajeito-accent) !important;background:transparent !important;}.ajeito-select-badge{position:absolute;top:-24px;left:-1.5px;display:inline-flex;align-items:center;gap:var(--ajeito-space-1);max-width:320px;height:20px;padding:0 2px 0 6px;background:var(--ajeito-select-badge-bg);color:var(--ajeito-text-on-accent);font-size:var(--ajeito-text-sm);font-weight:var(--ajeito-weight-medium);line-height:1;border-radius:var(--ajeito-radius-xs);white-space:nowrap;pointer-events:auto;}.ajeito-select-badge-name{min-width:0;padding-right:4px;overflow:hidden;text-overflow:ellipsis;}.ajeito-select-badge .ajeito-behavior-pill{height:auto;padding:0;background:transparent;color:inherit;opacity:0.9;}.ajeito-select-badge .ajeito-rsc-pill{height:14px;padding:0 4px;background:rgba(255,255,255,0.2);color:var(--ajeito-text-on-accent);}.ajeito-select-badge-btn{display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;width:16px;height:16px;padding:0;background:transparent;border:none;border-radius:3px;color:inherit;cursor:pointer;transition:background-color var(--ajeito-duration-fast) var(--ajeito-ease);}.ajeito-select-badge-btn:hover{background:rgba(255,255,255,0.2);}.ajeito-move-grip{display:none;touch-action:none;user-select:none;}.ajeito-role-pill{display:inline-flex;align-items:center;gap:3px;height:16px;padding:0 5px;border-radius:var(--ajeito-radius-xs);font-size:var(--ajeito-text-xs);font-weight:var(--ajeito-weight-medium);line-height:1;}.ajeito-role-pill--atom{background:var(--ajeito-atom-bg);color:var(--ajeito-atom-fg);}.ajeito-role-pill--molecule{background:var(--ajeito-molecule-bg);color:var(--ajeito-molecule-fg);}.ajeito-role-pill--organism{background:var(--ajeito-organism-bg);color:var(--ajeito-organism-fg);}.ajeito-role-pill--page{background:var(--ajeito-page-bg);color:var(--ajeito-page-fg);}.ajeito-behavior-pill{display:inline-flex;align-items:center;gap:3px;height:16px;padding:0 5px;border-radius:var(--ajeito-radius-xs);background:var(--ajeito-warning-soft);color:var(--ajeito-warning);font-size:var(--ajeito-text-xs);font-weight:var(--ajeito-weight-medium);line-height:1;}.ajeito-rsc-pill{display:inline-flex;align-items:center;gap:3px;height:16px;padding:0 5px;border-radius:var(--ajeito-radius-xs);font-size:var(--ajeito-text-xs);font-weight:var(--ajeito-weight-medium);line-height:1;}.ajeito-rsc-pill--server{background:var(--ajeito-accent-soft);color:var(--ajeito-accent-glow);}.ajeito-rsc-pill--client{background:var(--ajeito-component-soft);color:var(--ajeito-component);}.ajeito-handle{position:absolute;--ajeito-hit-x:50%;--ajeito-hit-y:50%;width:min(var(--ajeito-handle-size,20px),var(--ajeito-handle-hit-x,20px));height:min(var(--ajeito-handle-size,20px),var(--ajeito-handle-hit-y,20px));transform:translate(calc(-1 * var(--ajeito-hit-x)),calc(-1 * var(--ajeito-hit-y)));pointer-events:auto;touch-action:none;}.ajeito-handle::after{content:'';position:absolute;top:var(--ajeito-hit-y);left:var(--ajeito-hit-x);width:min(7px,100%);height:min(7px,100%);background:var(--ajeito-handle-fill);border:1px solid var(--ajeito-select-color,var(--ajeito-accent));border-radius:1px;transform:translate(-50%,-50%);pointer-events:none;}.ajeito-handle:hover::after{transform:translate(-50%,-50%) scale(1.2);}.ajeito-handle--nw,.ajeito-handle--n,.ajeito-handle--ne{--ajeito-hit-y:72%;}.ajeito-handle--sw,.ajeito-handle--s,.ajeito-handle--se{--ajeito-hit-y:28%;}.ajeito-handle--nw,.ajeito-handle--w,.ajeito-handle--sw{--ajeito-hit-x:72%;}.ajeito-handle--ne,.ajeito-handle--e,.ajeito-handle--se{--ajeito-hit-x:28%;}.ajeito-handle--nw{top:0;left:0;cursor:nwse-resize;}.ajeito-handle--n{top:0;left:50%;cursor:ns-resize;}.ajeito-handle--ne{top:0;left:100%;cursor:nesw-resize;}.ajeito-handle--e{top:50%;left:100%;cursor:ew-resize;}.ajeito-handle--se{top:100%;left:100%;cursor:nwse-resize;}.ajeito-handle--s{top:100%;left:50%;cursor:ns-resize;}.ajeito-handle--sw{top:100%;left:0;cursor:nesw-resize;}.ajeito-handle--w{top:50%;left:0;cursor:ew-resize;}@media (any-pointer:coarse){.ajeito-select-badge{height:44px;z-index:1;}.ajeito-select-badge--above{transform:translateY(-28px);}.ajeito-select-badge-btn{width:44px;height:44px;}.ajeito-move-grip:not([hidden]){display:inline-flex;width:auto;min-width:44px;gap:4px;padding-inline:6px;cursor:grab;}.ajeito-handle{--ajeito-handle-size:44px;}.ajeito-handle--nw,.ajeito-handle--n,.ajeito-handle--ne{--ajeito-hit-y:86%;}.ajeito-handle--sw,.ajeito-handle--s,.ajeito-handle--se{--ajeito-hit-y:14%;}.ajeito-handle--nw,.ajeito-handle--w,.ajeito-handle--sw{--ajeito-hit-x:86%;}.ajeito-handle--ne,.ajeito-handle--e,.ajeito-handle--se{--ajeito-hit-x:14%;}#ajeito-hud-drag,#ajeito-hud-edit-text{min-height:44px;}#ajeito-hud-close{min-width:44px;min-height:44px;}}.ajeito-dim-pill{--ajeito-dim-bg:var(--ajeito-accent-hover);position:absolute;bottom:-26px;left:50%;transform:translateX(-50%);display:inline-flex;align-items:center;gap:var(--ajeito-space-1);white-space:nowrap;pointer-events:auto;user-select:none;}.ajeito-dim-pill--component{--ajeito-dim-bg:var(--ajeito-component-solid);}.ajeito-dim-pill--warning{--ajeito-dim-bg:var(--ajeito-warning-solid);}.ajeito-dim-pill--grid{--ajeito-dim-bg:var(--ajeito-accent);}.ajeito-dim-value{display:inline-flex;align-items:center;gap:var(--ajeito-space-1);height:20px;padding:0 2px 0 6px;background:var(--ajeito-dim-bg);color:var(--ajeito-text-on-accent);font-family:var(--ajeito-font-mono);font-size:var(--ajeito-text-sm);font-weight:var(--ajeito-weight-medium);font-variant-numeric:tabular-nums;border-radius:var(--ajeito-radius-xs);}.ajeito-ratio-lock-btn{display:inline-flex;align-items:center;justify-content:center;width:16px;height:16px;padding:0;background:transparent;border:none;border-radius:3px;color:var(--ajeito-text-on-accent);opacity:0.75;line-height:1;cursor:pointer;transition:background-color var(--ajeito-duration-fast) var(--ajeito-ease),opacity var(--ajeito-duration-fast) var(--ajeito-ease);}.ajeito-ratio-lock-btn:hover{background:rgba(255,255,255,0.2);opacity:1;}.ajeito-ratio-lock-btn--active{background:rgba(255,255,255,0.24);opacity:1;}.ajeito-dim-badge{display:inline-flex;align-items:center;gap:3px;height:20px;padding:0 6px;background:var(--ajeito-bg-elevated);color:var(--ajeito-text-secondary);border-radius:var(--ajeito-radius-xs);box-shadow:var(--ajeito-shadow-menu);font-family:var(--ajeito-font-mono);font-size:var(--ajeito-text-sm);font-variant-numeric:tabular-nums;}.ajeito-dim-badge[data-tone="muted"]{color:var(--ajeito-text-tertiary);}.ajeito-dim-badge[data-tone="warning"]{color:var(--ajeito-warning);}.ajeito-dim-badge[data-tone="component"]{color:var(--ajeito-component);}.ajeito-dim-badge[data-tone="accent"]{color:var(--ajeito-accent-glow);}.ajeito-hud{position:fixed;width:320px;max-width:320px;box-sizing:border-box;background:var(--ajeito-bg-surface);color:var(--ajeito-text-primary);border:none;border-radius:var(--ajeito-radius-lg);box-shadow:var(--ajeito-shadow-elevation);padding:0;pointer-events:auto;display:none;flex-direction:column !important;gap:0;font-size:var(--ajeito-text-sm);z-index:var(--ajeito-z-hud);max-height:calc(100vh - 40px);overflow-y:auto;overflow-x:hidden;transition:box-shadow var(--ajeito-duration) var(--ajeito-ease);scrollbar-width:thin;scrollbar-color:rgba(255,255,255,0.16) transparent;}.ajeito-ui-layer .ajeito-hud{max-height:calc(100vh - 136px);}.ajeito-hud-context details{padding:4px 0;}.ajeito-hud-context summary{cursor:pointer;min-height:24px;color:#f8fafc;font-weight:var(--ajeito-weight-medium);}.ajeito-hud-context details ul,.ajeito-scope-explanation{margin:4px 0;}.ajeito-hud .ajeito-hud-multi-banner{white-space:normal;height:auto;}.ajeito-hud-tab--active,.ajeito-seg-btn--active{color:#f8fafc;}.ajeito-hud [hidden]{display:none !important;}.ajeito-hud-sticky-header{position:sticky;top:0;z-index:10;background:var(--ajeito-bg-surface);display:flex;flex-direction:column;gap:var(--ajeito-space-2);width:100%;flex-shrink:0;padding:var(--ajeito-space-2) var(--ajeito-space-3) var(--ajeito-space-2);border-bottom:1px solid var(--ajeito-border-subtle);border-radius:var(--ajeito-radius-lg) var(--ajeito-radius-lg) 0 0;}.ajeito-hud-body{display:flex;flex-direction:column;flex:1 1 auto;min-height:0;gap:0;width:100%;max-height:calc(100vh - 84px);padding-bottom:var(--ajeito-space-1);overflow-y:auto;overflow-x:hidden;overscroll-behavior:contain;scrollbar-width:thin;scrollbar-color:rgba(255,255,255,0.16) transparent;}.ajeito-hud::-webkit-scrollbar,.ajeito-hud-body::-webkit-scrollbar{width:4px;}.ajeito-hud::-webkit-scrollbar-track,.ajeito-hud-body::-webkit-scrollbar-track{background:transparent;}.ajeito-hud::-webkit-scrollbar-thumb,.ajeito-hud-body::-webkit-scrollbar-thumb{background:rgba(255,255,255,0.16);border-radius:9999px;}.ajeito-hud::-webkit-scrollbar-thumb:hover,.ajeito-hud-body::-webkit-scrollbar-thumb:hover{background:rgba(255,255,255,0.3);}.ajeito-hud[data-scope="component-definition"],.ajeito-hud[data-scope="design-system-and-docs"]{box-shadow:inset 0 1px 0 var(--ajeito-component),var(--ajeito-shadow-elevation);}.ajeito-hud[data-scope="instance-only"]{box-shadow:var(--ajeito-shadow-elevation);}.ajeito-hud-header{display:flex;align-items:center;justify-content:space-between;gap:var(--ajeito-space-2);width:100%;min-height:var(--ajeito-control-h);margin-right:-4px;cursor:grab;touch-action:none;flex-shrink:0;}.ajeito-hud-header:active{cursor:grabbing;}.ajeito-hud-title{display:flex;align-items:center;gap:6px;flex:1;min-width:0;overflow:hidden;white-space:nowrap;}.ajeito-hud-name{min-width:0;flex:0 1 auto;overflow:hidden;text-overflow:ellipsis;color:var(--ajeito-text-primary);font-size:13px;font-weight:var(--ajeito-weight-strong);}.ajeito-hud-file{min-width:0;flex:0 1 auto;overflow:hidden;text-overflow:ellipsis;color:var(--ajeito-text-tertiary);font-family:var(--ajeito-font-mono);font-size:var(--ajeito-text-sm);font-weight:var(--ajeito-weight-regular);}.ajeito-hud-role--atom{background:var(--ajeito-atom-bg);color:var(--ajeito-atom-fg);}.ajeito-hud-role--molecule{background:var(--ajeito-molecule-bg);color:var(--ajeito-molecule-fg);}.ajeito-hud-role--organism{background:var(--ajeito-organism-bg);color:var(--ajeito-organism-fg);}.ajeito-hud-role--page{background:var(--ajeito-page-bg);color:var(--ajeito-page-fg);}.ajeito-hud-multi-banner{display:flex;align-items:center;gap:6px;color:var(--ajeito-text-secondary);font-size:var(--ajeito-text-sm);}.ajeito-hud-tabs,.ajeito-devmode-tabs,.ajeito-palette-targets{display:flex;align-items:center;gap:2px;padding:2px;background:var(--ajeito-bg-control);border:none;border-radius:var(--ajeito-radius-sm);}.ajeito-hud-tabs{width:100%;flex-shrink:0;}.ajeito-hud-tab,.ajeito-devmode-tab-btn,.ajeito-palette-target-btn{display:inline-flex;align-items:center;justify-content:center;flex:1;gap:var(--ajeito-space-1);height:20px;padding:0 6px;background:transparent;border:none;border-radius:var(--ajeito-radius-xs);color:var(--ajeito-text-secondary);font-size:var(--ajeito-text-sm);font-weight:var(--ajeito-weight-medium);white-space:nowrap;cursor:pointer;transition:background-color var(--ajeito-duration-fast) var(--ajeito-ease),color var(--ajeito-duration-fast) var(--ajeito-ease);}.ajeito-hud-tab:hover,.ajeito-devmode-tab-btn:hover,.ajeito-palette-target-btn:hover{color:var(--ajeito-text-primary);}.ajeito-breadcrumbs-section{display:flex;align-items:center;gap:var(--ajeito-space-1);width:100%;min-width:0;}.ajeito-breadcrumbs-trail{display:flex;align-items:center;flex:1;flex-wrap:nowrap;gap:2px;min-width:0;overflow-x:auto;overflow-y:hidden;white-space:nowrap;scrollbar-width:none;}.ajeito-breadcrumbs-trail::-webkit-scrollbar{display:none;}.ajeito-breadcrumbs-trail--react,.ajeito-breadcrumbs-trail--dom{padding:0;}.ajeito-breadcrumbs-label{display:none;}.ajeito-crumb-pill{display:inline-flex;align-items:center;flex-shrink:0;gap:var(--ajeito-space-1);height:20px;padding:0 4px;background:transparent;border:none;border-radius:var(--ajeito-radius-xs);color:var(--ajeito-text-secondary);font-family:var(--ajeito-font-mono);font-size:var(--ajeito-text-sm);font-weight:var(--ajeito-weight-regular);white-space:nowrap;cursor:pointer;transition:background-color var(--ajeito-duration-fast) var(--ajeito-ease),color var(--ajeito-duration-fast) var(--ajeito-ease);}.ajeito-crumb-pill:hover{background:var(--ajeito-bg-hover);color:var(--ajeito-text-primary);}.ajeito-crumb-pill--current{color:var(--ajeito-text-primary);font-weight:var(--ajeito-weight-medium);cursor:default;}.ajeito-crumb-pill--react{color:var(--ajeito-text-secondary);}.ajeito-crumb-pill--react:hover{background:var(--ajeito-bg-hover);color:var(--ajeito-text-primary);}.ajeito-crumb-pill--react.ajeito-crumb-pill--current{color:var(--ajeito-text-primary);font-weight:var(--ajeito-weight-medium);}.ajeito-crumb-sep{display:inline-flex;align-items:center;flex-shrink:0;color:var(--ajeito-text-tertiary);}.ajeito-role-dot{display:inline-block;width:6px;height:6px;border-radius:50%;flex-shrink:0;}.ajeito-role-dot--atom{background:var(--ajeito-atom-fg);}.ajeito-role-dot--molecule{background:var(--ajeito-molecule-fg);}.ajeito-role-dot--organism{background:var(--ajeito-organism-fg);}.ajeito-role-dot--page{background:var(--ajeito-page-fg);}.ajeito-breadcrumbs-actions{display:flex;align-items:center;flex-shrink:0;gap:2px;margin-right:-4px;}.ajeito-jump-btn{display:inline-flex;align-items:center;gap:var(--ajeito-space-1);height:20px;padding:0 6px;background:transparent;border:none;border-radius:var(--ajeito-radius-xs);color:var(--ajeito-text-secondary);font-size:var(--ajeito-text-sm);cursor:pointer;}.ajeito-jump-btn:hover{background:var(--ajeito-bg-hover);color:var(--ajeito-text-primary);}.ajeito-section{display:flex;flex-direction:column;gap:var(--ajeito-space-2);width:100%;min-width:0;flex-shrink:0;}.ajeito-section-label{display:flex;align-items:center;justify-content:space-between;width:100%;color:var(--ajeito-text-secondary);font-size:var(--ajeito-text-sm);font-weight:var(--ajeito-weight-medium);}.ajeito-section--behaviors{padding:0;background:transparent;border:none;box-shadow:none;}.ajeito-hud-context{padding:var(--ajeito-space-3) var(--ajeito-space-3) var(--ajeito-space-3);gap:10px;}.ajeito-context-group{display:flex;flex-direction:column;gap:6px;width:100%;min-width:0;}.ajeito-context-label-row{display:flex;align-items:center;justify-content:space-between;gap:var(--ajeito-space-2);}.ajeito-context-label{color:var(--ajeito-text-secondary);font-size:var(--ajeito-text-sm);font-weight:var(--ajeito-weight-medium);}.ajeito-bp-chip{background:transparent;color:var(--ajeito-text-tertiary);padding:0;}.ajeito-segmented--2{grid-template-columns:repeat(2,1fr);}.ajeito-segmented--states{display:flex;}.ajeito-segmented--states .ajeito-seg-btn{position:relative;flex:1 1 auto;padding:0 4px;}.ajeito-segmented--icons{display:inline-flex;width:auto;}.ajeito-segmented--icons .ajeito-seg-btn{width:28px;padding:0;}.ajeito-hud-scope .ajeito-seg-btn--active[data-scope="component-definition"],.ajeito-hud-scope .ajeito-seg-btn--active[data-scope="design-system-and-docs"]{color:var(--ajeito-component) !important;}.ajeito-state-dot{position:absolute;top:3px;right:3px;width:4px;height:4px;border-radius:50%;background:var(--ajeito-accent);pointer-events:none;}.ajeito-empty-row{display:flex;align-items:center;justify-content:space-between;gap:var(--ajeito-space-2);min-height:var(--ajeito-control-h);color:var(--ajeito-text-tertiary);font-size:var(--ajeito-text-sm);}.ajeito-empty-row .ajeito-btn{margin-right:-8px;}.ajeito-behavior-warning{display:flex;align-items:center;gap:6px;min-width:0;color:var(--ajeito-text-secondary);font-size:var(--ajeito-text-sm);line-height:16px;}.ajeito-behavior-warning-icon{display:inline-flex;flex-shrink:0;color:var(--ajeito-warning);}.ajeito-behavior-warning-text{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}.ajeito-behavior-warning-more{flex-shrink:0;color:var(--ajeito-text-tertiary);font-family:var(--ajeito-font-mono);font-variant-numeric:tabular-nums;}.ajeito-cascade-breadcrumb{display:flex;align-items:center;gap:var(--ajeito-space-1);color:var(--ajeito-text-secondary);font-size:var(--ajeito-text-sm);}.ajeito-cascade-context-bar{display:flex;align-items:center;justify-content:space-between;gap:var(--ajeito-space-2);width:100%;color:var(--ajeito-text-secondary);font-size:var(--ajeito-text-sm);}.ajeito-cascade-subhead{display:flex;align-items:center;justify-content:space-between;color:var(--ajeito-text-primary);font-size:var(--ajeito-text-sm);font-weight:var(--ajeito-weight-strong);}.ajeito-inheritance-tag{display:inline-flex;align-items:center;height:16px;padding:0 5px;border-radius:var(--ajeito-radius-xs);font-size:var(--ajeito-text-xs);font-weight:var(--ajeito-weight-medium);line-height:1;}.ajeito-inheritance-tag--inherited{color:var(--ajeito-text-tertiary);}.ajeito-inheritance-tag--overridden{background:var(--ajeito-accent-soft);color:var(--ajeito-accent-glow);}.ajeito-behavior-chips{min-width:0;}.ajeito-behavior-chip{display:inline-flex;align-items:center;gap:var(--ajeito-space-1);height:20px;padding:0 6px;border-radius:var(--ajeito-radius-xs);background:var(--ajeito-bg-control);color:var(--ajeito-text-secondary);font-size:var(--ajeito-text-sm);}.ajeito-behavior-chip--rsc{background:var(--ajeito-accent-soft);color:var(--ajeito-accent-glow);}.ajeito-behavior-chip--handler{font-family:var(--ajeito-font-mono);}`;
const ACCORDIONS_PALETTE_STYLES = `
.ajeito-accordion-group{display:flex;flex-direction:column;width:100%;border-top:1px solid var(--ajeito-border-subtle);}.ajeito-accordion-item{display:flex;flex-direction:column;width:100%;border-top:1px solid rgba(255,255,255,0.06);}.ajeito-accordion-item:first-child{border-top:none;}.ajeito-accordion-header{display:flex;align-items:center;justify-content:space-between;gap:var(--ajeito-space-2);min-height:32px;margin:2px 4px;padding:6px 8px;cursor:pointer;border-radius:var(--ajeito-radius-sm);user-select:none;transition:background-color var(--ajeito-duration-fast) var(--ajeito-ease);}.ajeito-accordion-header:hover{background:rgba(255,255,255,0.04);}.ajeito-accordion-header:focus-visible{outline-offset:-2px;}.ajeito-accordion-title{display:flex;align-items:center;gap:6px;min-width:0;overflow:hidden;}.ajeito-accordion-chevron{display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;width:12px;height:12px;color:var(--ajeito-text-tertiary);transition:transform var(--ajeito-duration) var(--ajeito-ease);transform:rotate(0deg);}.ajeito-accordion-item--open .ajeito-accordion-chevron{transform:rotate(90deg);}.ajeito-accordion-heading{color:var(--ajeito-text-primary);font-size:var(--ajeito-text-md);font-weight:var(--ajeito-weight-strong);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}.ajeito-accordion-status{display:flex;align-items:center;gap:2px;flex-shrink:0;margin:-4px -4px -4px 0;}.ajeito-accordion-body{display:flex;flex-direction:column;gap:var(--ajeito-space-2);width:100%;padding:var(--ajeito-space-1) var(--ajeito-space-3) var(--ajeito-space-3);}.ajeito-section-inherited{padding-right:4px;color:var(--ajeito-text-tertiary);font-size:var(--ajeito-text-sm);}.ajeito-revert-btn{color:var(--ajeito-text-secondary);}.ajeito-autofix-hint{color:var(--ajeito-warning);}.ajeito-accordion-item--open .ajeito-autofix-hint{display:none;}.ajeito-prop-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:var(--ajeito-space-2);width:100%;}.ajeito-prop{display:flex;flex-direction:column;gap:var(--ajeito-space-1);min-width:0;}.ajeito-prop--wide{grid-column:1 / -1;}#ajeito-dimension-limits>summary{cursor:pointer;color:var(--ajeito-text-secondary);font-size:var(--ajeito-text-sm);}#ajeito-dimension-limits[open]>.ajeito-prop-grid{margin-top:var(--ajeito-space-2);}.ajeito-field--text{padding:0 4px 0 6px;}.ajeito-field-input--text{text-overflow:ellipsis;}.ajeito-field-input--text::placeholder{color:var(--ajeito-text-tertiary);}.ajeito-field:has(.ajeito-field-input[aria-invalid="true"]){border-color:var(--ajeito-danger);}.ajeito-field-hint{color:var(--ajeito-danger-text);font-size:var(--ajeito-text-sm);line-height:14px;}.ajeito-prop-caption{color:var(--ajeito-text-tertiary);font-size:var(--ajeito-text-sm);line-height:14px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}.ajeito-prop-row{display:flex;align-items:center;gap:var(--ajeito-space-1);}.ajeito-prop .ajeito-field,.ajeito-prop .ajeito-scrubber-field,.ajeito-prop .ajeito-color-chip{width:100%;}.ajeito-field-input::-webkit-outer-spin-button,.ajeito-field-input::-webkit-inner-spin-button{-webkit-appearance:none;margin:0;}.ajeito-field-input[type="number"]{-moz-appearance:textfield;appearance:textfield;}.ajeito-field-prefix--static{cursor:default;}.ajeito-field-prefix--static:hover{color:var(--ajeito-text-tertiary);}.ajeito-field--select{justify-content:space-between;gap:var(--ajeito-space-1);padding:0 4px 0 8px;color:var(--ajeito-text-primary);font-size:var(--ajeito-text-sm);text-align:left;cursor:pointer;}.ajeito-field--select[aria-expanded="true"]{border-color:var(--ajeito-border-focus);}.ajeito-field--native-select{padding:0 4px;color:var(--ajeito-text-primary);color-scheme:dark;font-family:inherit;font-size:var(--ajeito-text-sm);text-overflow:ellipsis;cursor:pointer;}.ajeito-field-value{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}.ajeito-field-chevron{display:inline-flex;flex-shrink:0;color:var(--ajeito-text-tertiary);}.ajeito-menu-item-label{flex:1;min-width:0;}.ajeito-color-row{display:flex;align-items:center;gap:var(--ajeito-space-1);width:100%;min-width:0;}.ajeito-prop-label{flex-shrink:0;width:40px;color:var(--ajeito-text-tertiary);font-size:var(--ajeito-text-sm);}.ajeito-row{display:flex;align-items:center;gap:6px;width:100%;min-width:0;}.ajeito-color-chip{position:relative;display:flex;align-items:center;gap:6px;flex:1;min-width:0;height:var(--ajeito-control-h);padding:0 6px 0 4px;background:var(--ajeito-bg-control);border:1px solid transparent;border-radius:var(--ajeito-radius-xs);cursor:pointer;overflow:hidden;white-space:nowrap;transition:border-color var(--ajeito-duration-fast) var(--ajeito-ease);}.ajeito-color-chip:hover{border-color:var(--ajeito-border-default);}.ajeito-color-chip:focus-within,.ajeito-color-chip:focus-visible{border-color:var(--ajeito-border-focus);outline:none;}.ajeito-swatch-preview{flex-shrink:0;width:16px;height:16px;border-radius:3px;background:var(--swatch,transparent);box-shadow:inset 0 0 0 1px rgba(255,255,255,0.12);}.ajeito-swatch-hex{flex-shrink:0;color:var(--ajeito-text-primary);font-family:var(--ajeito-font-mono);font-size:var(--ajeito-text-sm);font-variant-numeric:tabular-nums;}.ajeito-color-chip--inherited .ajeito-swatch-hex{color:var(--ajeito-text-tertiary);}.ajeito-swatch-label{min-width:0;overflow:hidden;text-overflow:ellipsis;color:var(--ajeito-text-tertiary);font-size:var(--ajeito-text-sm);}.ajeito-color-input{position:absolute;opacity:0;pointer-events:none;width:0;height:0;}.ajeito-color-input::-webkit-color-swatch-wrapper{padding:0;}.ajeito-color-input::-webkit-color-swatch{border:1px solid var(--ajeito-border-default);border-radius:var(--ajeito-radius-xs);}.ajeito-token-pill{display:inline-flex;align-items:center;flex-shrink:1;min-width:0;height:16px;padding:0 4px;overflow:hidden;text-overflow:ellipsis;border-radius:var(--ajeito-radius-xs);background:var(--ajeito-bg-pressed);color:var(--ajeito-text-secondary);font-family:var(--ajeito-font-mono);font-size:var(--ajeito-text-xs);font-weight:var(--ajeito-weight-medium);line-height:1;white-space:nowrap;}.ajeito-color-chip--token .ajeito-swatch-hex{display:none;}.ajeito-color-chip .ajeito-token-pill{display:block;height:auto;padding:0;background:none;color:var(--ajeito-text-primary);font-size:var(--ajeito-text-sm);font-weight:var(--ajeito-weight-regular);}.ajeito-color-chip--inherited .ajeito-token-pill{color:var(--ajeito-text-tertiary);}.ajeito-tailwind-palette-panel{display:flex;flex-direction:column;gap:var(--ajeito-space-2);width:100%;padding:var(--ajeito-space-2);background:var(--ajeito-bg-control);border:none;border-radius:var(--ajeito-radius-sm);}.ajeito-palette-header{display:flex;align-items:center;justify-content:space-between;gap:var(--ajeito-space-2);width:100%;}.ajeito-palette-header .ajeito-palette-targets{flex:1;background:var(--ajeito-bg-surface);}.ajeito-palette-scope-badge{display:inline-flex;align-items:center;gap:3px;flex-shrink:0;color:var(--ajeito-component);font-size:var(--ajeito-text-sm);white-space:nowrap;}.ajeito-palette-scope-badge--ds{color:var(--ajeito-component);}.ajeito-palette-scope-badge--inst{color:var(--ajeito-text-tertiary);}.ajeito-palette-families-bar{display:grid;grid-template-columns:repeat(11,minmax(0,1fr));gap:2px;width:100%;}.ajeito-palette-family-btn{display:inline-flex;align-items:center;justify-content:center;height:20px;padding:0;background:transparent;border:none;border-radius:var(--ajeito-radius-xs);cursor:pointer;transition:background-color var(--ajeito-duration-fast) var(--ajeito-ease);}.ajeito-palette-family-btn:hover{background:var(--ajeito-bg-hover);}.ajeito-family-dot{display:inline-block;flex-shrink:0;width:12px;height:12px;border-radius:50%;background:var(--swatch,transparent);box-shadow:inset 0 0 0 1px rgba(255,255,255,0.12);}.ajeito-palette-shades-grid{display:grid;grid-template-columns:repeat(13,minmax(0,1fr));gap:2px;width:100%;}.ajeito-palette-swatch-btn{position:relative;display:block;width:100%;height:18px;padding:0;background:var(--swatch,transparent);border:none;border-radius:3px;box-shadow:inset 0 0 0 1px rgba(255,255,255,0.08);cursor:pointer;}.ajeito-palette-swatch-btn:hover{z-index:2;box-shadow:0 0 0 1px var(--ajeito-text-primary);}.ajeito-palette-swatch-btn--active{z-index:3;box-shadow:0 0 0 1px var(--ajeito-bg-control),0 0 0 2px var(--ajeito-accent);}.ajeito-wcag-badge{display:inline-flex;align-items:center;gap:3px;flex-shrink:0;height:16px;padding:0 5px;border-radius:var(--ajeito-radius-xs);font-family:var(--ajeito-font-mono);font-size:var(--ajeito-text-xs);font-weight:var(--ajeito-weight-medium);font-variant-numeric:tabular-nums;line-height:1;white-space:nowrap;}.ajeito-wcag-badge--pass{background:var(--ajeito-success-soft);color:var(--ajeito-success);}.ajeito-wcag-badge--fail{background:var(--ajeito-danger-soft);color:var(--ajeito-danger-text);}.ajeito-autofix-btn{flex-shrink:0;padding:0 6px;}.ajeito-wcag-type-tag{display:inline-flex;align-items:center;color:var(--ajeito-text-tertiary);}.ajeito-btn-autofix{display:inline-flex;align-items:center;gap:var(--ajeito-space-1);color:var(--ajeito-text-secondary);cursor:pointer;}.ajeito-preset-chips{display:flex;flex-wrap:wrap;gap:var(--ajeito-space-1);flex:1;min-width:0;}.ajeito-chip-btn{display:inline-flex;align-items:center;gap:3px;flex-shrink:0;height:20px;padding:0 6px;background:var(--ajeito-bg-control);border:1px solid transparent;border-radius:var(--ajeito-radius-xs);color:var(--ajeito-text-secondary);font-size:var(--ajeito-text-sm);font-weight:var(--ajeito-weight-medium);white-space:nowrap;cursor:pointer;}.ajeito-chip-btn:hover{border-color:var(--ajeito-border-default);color:var(--ajeito-text-primary);}.ajeito-chip-btn--autofix{color:var(--ajeito-text-secondary);}.ajeito-seg-btn--active,.ajeito-seg-btn[aria-pressed="true"],.ajeito-hud-tab--active,.ajeito-devmode-tab-btn--active,.ajeito-palette-target-btn--active,.ajeito-palette-family-btn--active,.ajeito-chip-btn--active{background:var(--ajeito-bg-active) !important;color:var(--ajeito-text-primary) !important;border-color:transparent !important;box-shadow:var(--ajeito-shadow-segment);}.ajeito-scrubber-label{touch-action:pan-y;display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;min-width:22px;height:100%;padding:0 2px;border-radius:3px;color:var(--ajeito-text-tertiary);font-size:var(--ajeito-text-sm);font-weight:var(--ajeito-weight-medium);cursor:ew-resize;user-select:none;transition:color var(--ajeito-duration-fast) var(--ajeito-ease),background-color var(--ajeito-duration-fast) var(--ajeito-ease);}.ajeito-scrubber-label:hover,.ajeito-scrubber-label.is-dragging,.ajeito-scrubber-label--dragging{color:var(--ajeito-text-primary);}.ajeito-scrubber-label--accelerated{color:var(--ajeito-accent-glow) !important;background:var(--ajeito-accent-soft) !important;}.ajeito-scrubber-label--precision{color:var(--ajeito-text-primary) !important;background:var(--ajeito-bg-pressed) !important;}.ajeito-scrubber-unit{padding-right:2px;color:var(--ajeito-text-tertiary);font-family:var(--ajeito-font-mono);font-size:var(--ajeito-text-sm);}.ajeito-num-input{flex-shrink:0;width:44px;min-width:44px;padding:0 4px;background:transparent;border:none;color:var(--ajeito-text-primary);font-family:var(--ajeito-font-mono);font-size:var(--ajeito-text-sm);font-variant-numeric:tabular-nums;text-align:right;user-select:text;}.ajeito-num-input:focus{outline:none;}`;
const DEVMODE_TOOLBAR_TOASTS_STYLES = `
.ajeito-devmode-container{display:flex;flex-direction:column;gap:var(--ajeito-space-3);width:100%;padding:var(--ajeito-space-3);}.ajeito-code-block{display:flex;flex-direction:column;gap:6px;min-width:0;}.ajeito-code-block-header{display:flex;align-items:center;justify-content:space-between;gap:var(--ajeito-space-2);min-height:var(--ajeito-control-h);}.ajeito-code-block-header .ajeito-copy-btn{margin-right:-4px;}.ajeito-code-block-title{display:inline-flex;align-items:center;gap:6px;min-width:0;color:var(--ajeito-text-primary);font-size:var(--ajeito-text-md);font-weight:var(--ajeito-weight-strong);white-space:nowrap;}.ajeito-code-block-sub,.ajeito-code-block-count{min-width:0;overflow:hidden;text-overflow:ellipsis;color:var(--ajeito-text-tertiary);font-family:var(--ajeito-font-mono);font-size:var(--ajeito-text-sm);font-weight:var(--ajeito-weight-regular);font-variant-numeric:tabular-nums;}.ajeito-live-badge{display:inline-flex;align-items:center;gap:4px;color:var(--ajeito-text-tertiary);font-size:var(--ajeito-text-sm);font-weight:var(--ajeito-weight-regular);}.ajeito-live-dot{width:6px;height:6px;border-radius:50%;background:var(--ajeito-success);}.ajeito-copy-btn--done{width:auto;gap:4px;padding:0 6px;color:var(--ajeito-success);font-size:var(--ajeito-text-sm);font-weight:var(--ajeito-weight-medium);}.ajeito-copy-btn--done:hover{color:var(--ajeito-success);}.ajeito-diff-badge{display:inline-flex;align-items:center;height:16px;padding:0 5px;border-radius:var(--ajeito-radius-xs);background:var(--ajeito-bg-pressed);color:var(--ajeito-text-tertiary);font-size:var(--ajeito-text-xs);font-weight:var(--ajeito-weight-medium);line-height:1;}.ajeito-diff-badge--modified{background:var(--ajeito-success-soft);color:var(--ajeito-success);}.ajeito-diff-container{display:flex;flex-direction:column;max-height:200px;white-space:pre;overflow:auto;}.ajeito-diff-line,.ajeito-diff-line *{font-family:var(--ajeito-font-mono);}.ajeito-diff-line{display:block;padding:0 4px;border-radius:2px;}.ajeito-diff-line--add{background:var(--ajeito-success-soft);color:var(--ajeito-success);}.ajeito-diff-line--del{background:var(--ajeito-danger-soft);color:var(--ajeito-danger-text);}.ajeito-diff-line--ctx{color:var(--ajeito-text-secondary);}.ajeito-diff-line--hint{color:var(--ajeito-text-tertiary);font-style:italic;white-space:pre-wrap;}.ajeito-code-snippet{padding:var(--ajeito-space-2);background:var(--ajeito-bg-control);border:none;border-radius:var(--ajeito-radius-xs);color:var(--ajeito-text-primary);font-family:var(--ajeito-font-mono);font-size:var(--ajeito-text-sm);line-height:1.5;word-break:break-all;user-select:text;}.ajeito-code-snippet--muted,.ajeito-code-snippet--empty{color:var(--ajeito-text-secondary);}.ajeito-code-snippet--scroll{max-height:140px;overflow-y:auto;white-space:pre-wrap;}.ajeito-code-arrow{display:inline-flex;color:var(--ajeito-text-tertiary);}.ajeito-code-env{display:flex;flex-direction:column;gap:2px;}.ajeito-code-env-kind{display:inline-flex;align-items:center;gap:6px;}.ajeito-code-env-reason{color:var(--ajeito-text-tertiary);}.ajeito-topbar{position:fixed;bottom:12px;left:50%;transform:translateX(-50%);height:44px;background:var(--ajeito-bg-surface);backdrop-filter:blur(12px);border:none;border-radius:var(--ajeito-radius-lg);padding:6px;display:flex;align-items:center;gap:2px;box-shadow:var(--ajeito-shadow-elevation);pointer-events:auto;z-index:20;color:var(--ajeito-text-primary);font-size:var(--ajeito-text-sm);max-width:calc(100vw - 16px);box-sizing:border-box;overflow-x:auto;overflow-y:hidden;scrollbar-width:none;}.ajeito-topbar::-webkit-scrollbar{display:none;}.ajeito-topbar>*{flex-shrink:0;}#ajeito-btn-multi-select{display:none;}@media (any-pointer:coarse){#ajeito-btn-multi-select{display:inline-flex;}.ajeito-topbar{height:56px;--ajeito-toolbar-btn:44px;}.ajeito-topbar button{min-width:44px;min-height:44px;}.ajeito-send-more,.ajeito-send-status{margin-bottom:12px;}}.ajeito-topbar-group{display:flex;align-items:center;gap:2px;}.ajeito-topbar .ajeito-icon-btn:focus-visible,.ajeito-topbar .ajeito-btn:focus-visible{outline-offset:-2px;}.ajeito-topbar .ajeito-btn[aria-pressed="true"]{background:#334155;color:#f8fafc;}.ajeito-topbar .ajeito-btn--primary,.ajeito-send-dialog .ajeito-btn--primary{background:#1d4ed8;color:#fff;}.ajeito-topbar .ajeito-btn--primary:hover,.ajeito-send-dialog .ajeito-btn--primary:hover{background:#1e40af;}.ajeito-topbar .ajeito-badge-counter{min-width:24px;height:28px;background:#334155;color:#f8fafc;}.ajeito-send-status{position:fixed;bottom:62px;left:50%;transform:translateX(-50%);width:max-content;max-width:min(530px,calc(100vw - 16px));display:flex;align-items:center;gap:6px;padding:4px 8px;border-radius:var(--ajeito-radius-md);color:#e2e8f0;background:var(--ajeito-bg-surface);box-shadow:var(--ajeito-shadow-menu);font-size:var(--ajeito-text-sm);z-index:var(--ajeito-z-toolbar);}.ajeito-send-status:has(span:empty):not(:has(button)){display:none;}.ajeito-send-status button{pointer-events:auto;}.ajeito-send-more{position:fixed;bottom:116px;left:50%;transform:translateX(-50%);display:grid;gap:4px;padding:8px;max-height:calc(100dvh - 130px);overflow:auto;pointer-events:auto;background:var(--ajeito-bg-surface);border-radius:var(--ajeito-radius-md);box-shadow:var(--ajeito-shadow-menu);z-index:var(--ajeito-z-drawer);}.ajeito-send-more[hidden],.ajeito-compact-actions{display:none;}.ajeito-toolbar-compact .ajeito-topbar-secondary,.ajeito-toolbar-compact .ajeito-topbar-brand{display:none;}.ajeito-toolbar-compact .ajeito-compact-actions{display:grid;gap:4px;}.ajeito-send-dialog{position:fixed;inset:0;margin:auto;box-sizing:border-box;width:min(580px,calc(100vw - 24px));max-height:calc(100dvh - 24px);padding:16px;border:1px solid #475569;border-radius:var(--ajeito-radius-lg);background:var(--ajeito-bg-surface);color:#f8fafc;font-size:var(--ajeito-text-md);pointer-events:auto;overflow:auto;overflow-wrap:anywhere;user-select:text;}.ajeito-send-dialog::backdrop{background:#0008;}.ajeito-send-dialog h2,.ajeito-send-dialog h3{margin:0 0 8px;}.ajeito-send-dialog p,.ajeito-send-dialog ul{margin:0 0 10px;}.ajeito-send-dialog .ajeito-apply-plan-list{max-height:none;}.ajeito-send-dialog button{margin:4px 4px 4px 0;}.ajeito-send-dialog textarea{display:block;width:100%;min-height:150px;color:#f8fafc;background:var(--ajeito-bg-control);user-select:text;}.ajeito-send-entry{padding:8px 0;border-bottom:1px solid #475569;}.ajeito-send-dialog :focus-visible,.ajeito-send-more :focus-visible,.ajeito-send-status :focus-visible,.ajeito-topbar :focus-visible,.ajeito-hud summary:focus-visible,.ajeito-layer-item:focus-visible{outline:2px solid #93c5fd;outline-offset:-2px;}.ajeito-topbar-brand{position:relative;display:inline-flex;align-items:center;justify-content:center;width:var(--ajeito-toolbar-btn);height:var(--ajeito-toolbar-btn);color:var(--ajeito-accent-glow);cursor:default;}.ajeito-topbar-brand .ajeito-sse-dot{position:absolute;right:5px;bottom:6px;box-shadow:0 0 0 2px var(--ajeito-bg-surface);}.ajeito-led-dot{display:inline-block;width:6px;height:6px;border-radius:999px;background:var(--ajeito-success);}.ajeito-led-dot--inactive{background:var(--ajeito-text-disabled);}.ajeito-sse-dot{width:6px;height:6px;border-radius:50%;background:var(--ajeito-text-disabled);transition:background-color var(--ajeito-duration) var(--ajeito-ease);}.ajeito-sse-pill--connected .ajeito-sse-dot{background:var(--ajeito-success);}.ajeito-sse-pill--connected.ajeito-sse-pill--idle .ajeito-sse-dot{background:var(--ajeito-warning);}.ajeito-topbar-apply{margin-left:2px;gap:6px;}.ajeito-topbar-apply[aria-disabled="true"]{background:var(--ajeito-bg-active);color:#cbd5e1;cursor:default;}.ajeito-topbar-apply[aria-disabled="true"]:hover{background:var(--ajeito-bg-active);}.ajeito-topbar-apply:disabled,.ajeito-topbar-apply[disabled]{opacity:0.7;}@keyframes ajeito-spin{to{transform:rotate(360deg);}}.ajeito-badge-counter{display:inline-flex;align-items:center;justify-content:center;min-width:16px;height:16px;padding:0 4px;border-radius:var(--ajeito-radius-xs);background:var(--ajeito-bg-pressed);color:inherit;font-family:var(--ajeito-font-mono);font-size:var(--ajeito-text-xs);font-weight:var(--ajeito-weight-medium);font-variant-numeric:tabular-nums;line-height:1;}.ajeito-btn--primary .ajeito-badge-counter{background:rgba(255,255,255,0.2);}.ajeito-notes-input{width:160px;height:var(--ajeito-toolbar-btn);margin-left:2px;padding:0 var(--ajeito-space-2);background:var(--ajeito-bg-control);border:1px solid transparent;border-radius:var(--ajeito-radius-sm);color:var(--ajeito-text-primary);font-size:var(--ajeito-text-sm);user-select:text;transition:border-color var(--ajeito-duration-fast) var(--ajeito-ease);}.ajeito-notes-input::placeholder{color:#a9b6c7;}.ajeito-notes-input:hover{border-color:var(--ajeito-border-default);}.ajeito-notes-input:focus{outline:none;border-color:var(--ajeito-border-focus);}@media (max-width:640px){.ajeito-topbar{gap:1px;padding:4px;}.ajeito-topbar .ajeito-topbar-secondary,.ajeito-topbar-brand{display:none;}.ajeito-topbar>.ajeito-btn,.ajeito-topbar .ajeito-mode-btn{padding-inline:6px;}.ajeito-compact-actions{display:grid;gap:4px;}.ajeito-send-more{width:min(280px,calc(100vw - 24px));}.ajeito-notes-input{width:100%;}.ajeito-topbar .ajeito-icon-btn--lg,.ajeito-topbar-brand{width:28px;}.ajeito-topbar .ajeito-divider{margin:0 2px;}}.ajeito-toast-container{position:fixed;bottom:68px;left:50%;transform:translateX(-50%);display:flex;flex-direction:column;align-items:center;gap:var(--ajeito-space-2);width:max-content;max-width:calc(100vw - 32px);pointer-events:none;z-index:var(--ajeito-z-toast);}.ajeito-ui-layer:has(.ajeito-send-status:not(:has(span:empty)))~.ajeito-toast-container{bottom:94px;}.ajeito-toast{display:flex;align-items:flex-start;gap:var(--ajeito-space-2);max-width:360px;padding:var(--ajeito-space-2) var(--ajeito-space-3);background:var(--ajeito-bg-elevated);color:var(--ajeito-text-primary);border:none;border-radius:var(--ajeito-radius-md);box-shadow:var(--ajeito-shadow-menu);font-size:var(--ajeito-text-sm);font-weight:var(--ajeito-weight-regular);line-height:1.4;opacity:0;transform:translateY(4px);transition:opacity var(--ajeito-duration) var(--ajeito-ease),transform var(--ajeito-duration) var(--ajeito-ease);}.ajeito-toast--visible{opacity:1;transform:translateY(0);}.ajeito-toast-icon{display:inline-flex;flex-shrink:0;width:14px;height:15px;align-items:center;color:var(--ajeito-text-secondary);}.ajeito-toast-message{min-width:0;overflow-wrap:anywhere;}.ajeito-toast--info .ajeito-toast-icon{color:var(--ajeito-accent-glow);}.ajeito-toast--success .ajeito-toast-icon{color:var(--ajeito-success);}.ajeito-toast--warning .ajeito-toast-icon{color:var(--ajeito-warning);}.ajeito-toast--error .ajeito-toast-icon{color:var(--ajeito-danger-text);}`;
const CANVAS_TOOLS_STYLES = `
.ajeito-gizmo-layer{position:fixed;pointer-events:none;display:none;}.ajeito-radius-dot{position:absolute;width:9px;height:9px;border-radius:999px;background:var(--ajeito-handle-fill);border:1.5px solid var(--ajeito-accent);pointer-events:auto;cursor:pointer;touch-action:none;box-shadow:0 1px 2px rgba(0,0,0,0.35);transition:transform var(--ajeito-duration-fast) var(--ajeito-ease);}.ajeito-radius-dot:hover{transform:scale(1.35);}.ajeito-radius-dot--decoupled{box-shadow:0 0 0 1.5px var(--ajeito-accent),0 1px 2px rgba(0,0,0,0.35);}.ajeito-padding-bar{position:absolute;background:var(--ajeito-spacing-guide);border-radius:999px;pointer-events:auto;touch-action:none;box-shadow:0 1px 2px rgba(0,0,0,0.3);transition:transform var(--ajeito-duration-fast) var(--ajeito-ease);}.ajeito-padding-bar:hover{transform:scale(1.2);}.ajeito-padding-bar--h{width:24px;height:4px;cursor:ns-resize;}.ajeito-padding-bar--v{width:4px;height:24px;cursor:ew-resize;}@media (any-pointer:coarse){.ajeito-radius-dot::before,.ajeito-padding-bar::before{content:'';position:absolute;inset:-7px;}.ajeito-layer-item{min-height:44px;}.ajeito-inline-toolbar .ajeito-inline-action{min-width:44px;min-height:44px;}}.ajeito-padding-shade{position:absolute;inset:0;border-style:solid;border-color:var(--ajeito-spacing-guide-soft);pointer-events:none;display:none;}.ajeito-gizmo-pill{position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);display:none;padding:2px 6px;background:var(--ajeito-bg-elevated);color:var(--ajeito-text-primary);border:none;border-radius:var(--ajeito-radius-xs);box-shadow:var(--ajeito-shadow-menu);font-family:var(--ajeito-font-mono);font-size:var(--ajeito-text-sm);font-weight:var(--ajeito-weight-medium);font-variant-numeric:tabular-nums;white-space:nowrap;}.ajeito-gizmo-pill--guarded{color:var(--ajeito-warning);box-shadow:inset 0 0 0 1px var(--ajeito-warning),var(--ajeito-shadow-menu);}.ajeito-drop-line{position:fixed;background:#38bdf8;border-radius:999px;pointer-events:none;display:none;z-index:25;transition:top 60ms ease,left 60ms ease,width 60ms ease,height 60ms ease;}.ajeito-drop-line--map{background:#a855f7;}.ajeito-drop-badge{position:absolute;bottom:100%;left:50%;transform:translateX(-50%) translateY(-4px);padding:2px 6px;background:var(--ajeito-bg-elevated);color:var(--ajeito-accent-glow);border:none;border-radius:var(--ajeito-radius-xs);box-shadow:var(--ajeito-shadow-menu);font-family:var(--ajeito-font-mono);font-size:var(--ajeito-text-sm);font-weight:var(--ajeito-weight-medium);font-variant-numeric:tabular-nums;white-space:nowrap;pointer-events:none;}.ajeito-drop-badge--map{color:#d8b4fe;background:var(--ajeito-bg-elevated);}.ajeito-distance-guide{position:fixed;pointer-events:none;display:none;z-index:25;}.ajeito-distance-guide--h{border-top:1px dashed var(--ajeito-measure);height:0;}.ajeito-distance-guide--v{border-left:1px dashed var(--ajeito-measure);width:0;}.ajeito-distance-guide--top,.ajeito-distance-guide--bottom{border-left:1px dashed var(--ajeito-measure);width:0;}.ajeito-distance-guide--left,.ajeito-distance-guide--right{border-top:1px dashed var(--ajeito-measure);height:0;}.ajeito-distance-sibling-box{position:fixed;pointer-events:none;border:1px dashed var(--ajeito-measure);background:var(--ajeito-measure-soft);border-radius:2px;display:none;z-index:24;}.ajeito-distance-label{position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);padding:1px 4px;background:var(--ajeito-measure);color:var(--ajeito-text-on-accent);border-radius:3px;font-family:var(--ajeito-font-mono);font-size:var(--ajeito-text-xs);font-weight:var(--ajeito-weight-medium);font-variant-numeric:tabular-nums;white-space:nowrap;}.ajeito-select-box--secondary{position:fixed;pointer-events:none;border:1px solid rgba(59,130,246,0.6) !important;background:transparent !important;display:none;z-index:15;}.ajeito-select-box--secondary .ajeito-select-badge{top:-20px;left:-1px;height:18px;padding:0 6px;background:var(--ajeito-bg-elevated);color:var(--ajeito-text-secondary);font-family:var(--ajeito-font-mono);box-shadow:var(--ajeito-shadow-menu);}.ajeito-multi-badge{position:fixed;display:inline-flex;align-items:center;gap:6px;height:20px;padding:0 var(--ajeito-space-2);background:var(--ajeito-accent-hover);color:var(--ajeito-text-on-accent);border:none;border-radius:var(--ajeito-radius-xs);box-shadow:var(--ajeito-shadow-menu);font-size:var(--ajeito-text-sm);font-weight:var(--ajeito-weight-medium);white-space:nowrap;pointer-events:auto;z-index:25;}.ajeito-layers-drawer{position:fixed;top:12px;left:12px;width:260px;max-width:calc(100vw - 24px);max-height:calc(100vh - 80px);display:flex;flex-direction:column;background:var(--ajeito-bg-surface);border:none;border-radius:var(--ajeito-radius-lg);box-shadow:var(--ajeito-shadow-elevation);z-index:var(--ajeito-z-drawer);opacity:0;visibility:hidden;transform:translateX(-8px);pointer-events:none;transition:opacity var(--ajeito-duration) var(--ajeito-ease),transform var(--ajeito-duration) var(--ajeito-ease),visibility 0s linear var(--ajeito-duration);overflow:hidden;}.ajeito-layers-drawer--open{opacity:1;visibility:visible;transform:translateX(0);pointer-events:auto;transition:opacity var(--ajeito-duration) var(--ajeito-ease),transform var(--ajeito-duration) var(--ajeito-ease),visibility 0s;}.ajeito-layers-header{display:flex;align-items:center;justify-content:space-between;gap:var(--ajeito-space-2);flex-shrink:0;height:36px;padding:0 6px 0 var(--ajeito-space-3);}.ajeito-layers-title{display:flex;align-items:baseline;gap:6px;min-width:0;color:var(--ajeito-text-primary);font-size:var(--ajeito-text-md);font-weight:var(--ajeito-weight-strong);}.ajeito-layers-count{color:var(--ajeito-text-tertiary);font-family:var(--ajeito-font-mono);font-size:var(--ajeito-text-sm);font-weight:var(--ajeito-weight-regular);font-variant-numeric:tabular-nums;}.ajeito-layers-actions{display:flex;align-items:center;gap:2px;}.ajeito-layers-search-bar{flex-shrink:0;padding:0 var(--ajeito-space-2) var(--ajeito-space-2);border-bottom:1px solid var(--ajeito-border-subtle);}.ajeito-layers-search-field{display:flex;align-items:center;gap:6px;height:var(--ajeito-control-h);padding:0 var(--ajeito-space-2);background:var(--ajeito-bg-control);border:1px solid transparent;border-radius:var(--ajeito-radius-xs);cursor:text;transition:border-color var(--ajeito-duration-fast) var(--ajeito-ease);}.ajeito-layers-search-field:hover{border-color:var(--ajeito-border-default);}.ajeito-layers-search-field:focus-within{border-color:var(--ajeito-border-focus);}.ajeito-layers-search-icon{display:inline-flex;flex-shrink:0;color:var(--ajeito-text-tertiary);}.ajeito-layers-search-input{flex:1;width:100%;min-width:0;height:100%;padding:0;background:transparent;border:none;color:var(--ajeito-text-primary);font-size:var(--ajeito-text-sm);outline:none;user-select:text;}.ajeito-layers-search-input::placeholder{color:var(--ajeito-text-tertiary);}.ajeito-layers-tree{flex:1;min-height:0;padding:var(--ajeito-space-1);overflow-y:auto;overflow-x:hidden;}.ajeito-layers-tree[hidden],.ajeito-layers-empty[hidden]{display:none;}.ajeito-layers-empty{padding:var(--ajeito-space-4) var(--ajeito-space-3);color:var(--ajeito-text-tertiary);font-size:var(--ajeito-text-sm);text-align:center;}.ajeito-layer-item{display:flex;align-items:center;gap:var(--ajeito-space-1);height:var(--ajeito-control-h);padding-right:var(--ajeito-space-1);border-radius:var(--ajeito-radius-xs);color:var(--ajeito-text-secondary);font-size:var(--ajeito-text-sm);white-space:nowrap;cursor:pointer;user-select:none;transition:background-color var(--ajeito-duration-fast) var(--ajeito-ease),color var(--ajeito-duration-fast) var(--ajeito-ease);}.ajeito-layer-item:hover,.ajeito-layer-item--hovered{background:var(--ajeito-bg-hover);color:var(--ajeito-text-primary);}.ajeito-layer-item--selected,.ajeito-layer-item--selected:hover{background:var(--ajeito-accent-soft);color:var(--ajeito-text-primary);}.ajeito-layer-item--primary .ajeito-layer-name{font-weight:var(--ajeito-weight-medium);}.ajeito-layer-item--hidden .ajeito-layer-label,.ajeito-layer-item--hidden .ajeito-layer-icon{opacity:0.5;}.ajeito-layer-caret{display:flex;align-items:center;justify-content:center;flex-shrink:0;width:16px;height:16px;border-radius:var(--ajeito-radius-xs);color:var(--ajeito-text-tertiary);cursor:pointer;}.ajeito-layer-caret:hover{background:var(--ajeito-bg-pressed);color:var(--ajeito-text-primary);}.ajeito-layer-caret--empty{visibility:hidden;}.ajeito-layer-icon{display:flex;align-items:center;flex-shrink:0;color:var(--ajeito-text-tertiary);}.ajeito-layer-label{display:flex;align-items:center;gap:6px;flex:1;min-width:0;overflow:hidden;}.ajeito-layer-name{flex-shrink:0;max-width:100%;overflow:hidden;text-overflow:ellipsis;}.ajeito-layer-role{flex-shrink:0;color:var(--ajeito-text-tertiary);font-size:var(--ajeito-text-xs);font-weight:var(--ajeito-weight-medium);}.ajeito-layer-classes{min-width:0;color:var(--ajeito-text-tertiary);font-family:var(--ajeito-font-mono);font-size:var(--ajeito-text-sm);overflow:hidden;text-overflow:ellipsis;}.ajeito-layer-tools{display:flex;align-items:center;flex-shrink:0;gap:2px;margin-left:auto;opacity:0;transition:opacity var(--ajeito-duration-fast) var(--ajeito-ease);}.ajeito-layer-item:hover .ajeito-layer-tools,.ajeito-layer-item--selected .ajeito-layer-tools,.ajeito-layer-item:focus-within .ajeito-layer-tools{opacity:1;}.ajeito-layer-tools .ajeito-layer-btn--active{opacity:1;}.ajeito-layer-item--hidden .ajeito-layer-tools,.ajeito-layer-item--locked .ajeito-layer-tools{opacity:1;}.ajeito-layer-item--hidden:not(:hover):not(.ajeito-layer-item--selected) .ajeito-layer-btn:not(.ajeito-layer-btn--active),.ajeito-layer-item--locked:not(:hover):not(.ajeito-layer-item--selected) .ajeito-layer-btn:not(.ajeito-layer-btn--active){visibility:hidden;}.ajeito-layer-btn{display:flex;align-items:center;justify-content:center;width:20px;height:20px;padding:0;background:transparent;border:none;border-radius:var(--ajeito-radius-xs);color:var(--ajeito-text-tertiary);cursor:pointer;}.ajeito-layer-btn:hover{background:var(--ajeito-bg-pressed);color:var(--ajeito-text-primary);}.ajeito-layer-btn--active{color:var(--ajeito-text-primary);}.ajeito-layers-footer{display:flex;align-items:center;flex-shrink:0;height:28px;padding:0 var(--ajeito-space-3);border-top:1px solid var(--ajeito-border-subtle);color:var(--ajeito-text-tertiary);font-size:var(--ajeito-text-sm);}.ajeito-inline-toolbar{position:fixed;z-index:2147483647;display:flex;align-items:center;gap:var(--ajeito-space-1);padding:var(--ajeito-space-1);background:var(--ajeito-bg-elevated);border:none;border-radius:var(--ajeito-radius-md);box-shadow:var(--ajeito-shadow-menu);font-family:var(--ajeito-font-sans);pointer-events:auto;user-select:none;animation:ajeito-toolbar-fade-in var(--ajeito-duration-fast) var(--ajeito-ease);}@keyframes ajeito-toolbar-fade-in{from{opacity:0;transform:translateY(4px);}to{opacity:1;transform:translateY(0);}}.ajeito-inline-badge{display:inline-flex;align-items:center;gap:3px;height:16px;padding:0 5px;border-radius:var(--ajeito-radius-xs);font-size:var(--ajeito-text-xs);font-weight:var(--ajeito-weight-medium);line-height:1;}.ajeito-inline-badge--preserved{background:var(--ajeito-bg-pressed);color:var(--ajeito-text-secondary);margin-left:2px;}.ajeito-inline-badge--interp{background:var(--ajeito-bg-pressed);color:var(--ajeito-text-secondary);}.ajeito-inline-badge--preserved + .ajeito-inline-badge--interp{margin-left:2px;}.ajeito-inline-group{display:flex;align-items:center;gap:2px;}.ajeito-inline-btn{display:inline-flex;align-items:center;justify-content:center;width:var(--ajeito-control-h);height:var(--ajeito-control-h);padding:0;background:transparent;border:none;border-radius:var(--ajeito-radius-sm);color:var(--ajeito-text-secondary);font-size:var(--ajeito-text-sm);font-weight:var(--ajeito-weight-strong);cursor:pointer;transition:background-color var(--ajeito-duration-fast) var(--ajeito-ease),color var(--ajeito-duration-fast) var(--ajeito-ease);}.ajeito-inline-btn:hover{background:var(--ajeito-bg-hover);color:var(--ajeito-text-primary);}.ajeito-inline-btn--active{background:var(--ajeito-bg-active) !important;color:var(--ajeito-text-primary) !important;}.ajeito-inline-divider{flex-shrink:0;width:1px;height:16px;margin:0 2px;background:var(--ajeito-border-subtle);}.ajeito-inline-action{display:inline-flex;align-items:center;justify-content:center;width:var(--ajeito-control-h);height:var(--ajeito-control-h);padding:0;background:transparent;border:none;border-radius:var(--ajeito-radius-sm);color:var(--ajeito-text-secondary);font-size:var(--ajeito-text-sm);font-weight:var(--ajeito-weight-strong);cursor:pointer;transition:background-color var(--ajeito-duration-fast) var(--ajeito-ease),color var(--ajeito-duration-fast) var(--ajeito-ease);}.ajeito-inline-action--confirm:hover{background:var(--ajeito-success-soft);color:var(--ajeito-success);}.ajeito-inline-action--cancel:hover{background:var(--ajeito-danger-soft);color:var(--ajeito-danger-text);}`;
const APPLY_LOCK_STYLES = `
.ajeito-apply-lock{position:fixed;inset:0;z-index:var(--ajeito-z-lock);display:flex;align-items:center;justify-content:center;padding:var(--ajeito-space-4);background:rgba(10,10,10,0.55);pointer-events:auto;cursor:progress;overscroll-behavior:contain;touch-action:none;}.ajeito-apply-lock-card{display:flex;flex-direction:column;gap:var(--ajeito-space-3);width:min(400px,100%);max-height:calc(100vh - 32px);padding:var(--ajeito-space-4);background:var(--ajeito-bg-surface);color:var(--ajeito-text-primary);border-radius:var(--ajeito-radius-lg);box-shadow:var(--ajeito-shadow-elevation);cursor:default;outline:none;}.ajeito-apply-lock-card:focus-visible{box-shadow:var(--ajeito-shadow-elevation),0 0 0 2px var(--ajeito-border-focus);}.ajeito-apply-lock-head{display:flex;align-items:center;gap:var(--ajeito-space-2);}.ajeito-apply-lock-spinner{flex-shrink:0;width:16px;height:16px;border:2px solid var(--ajeito-border-default);border-top-color:var(--ajeito-accent-glow);border-radius:50%;animation:ajeito-spin 0.8s linear infinite;}.ajeito-apply-lock-title{flex:1;min-width:0;margin:0;font-size:var(--ajeito-text-md);font-weight:var(--ajeito-weight-strong);line-height:1.3;}.ajeito-apply-lock-timer{flex-shrink:0;font-family:var(--ajeito-font-mono);font-size:var(--ajeito-text-sm);color:var(--ajeito-text-tertiary);font-variant-numeric:tabular-nums;}.ajeito-apply-lock-status{margin:0;font-size:var(--ajeito-text-sm);line-height:1.45;color:var(--ajeito-text-secondary);overflow-wrap:anywhere;}.ajeito-apply-lock-plan{display:flex;flex-direction:column;gap:var(--ajeito-space-1);min-height:0;}.ajeito-apply-lock-plan-label{font-size:var(--ajeito-text-xs);font-weight:var(--ajeito-weight-medium);color:var(--ajeito-text-tertiary);text-transform:uppercase;letter-spacing:0.04em;}.ajeito-apply-plan-list{display:flex;flex-direction:column;gap:var(--ajeito-space-1);margin:0;padding:0;list-style:none;max-height:240px;overflow-y:auto;overscroll-behavior:contain;}.ajeito-apply-plan-item{display:flex;flex-direction:column;gap:2px;padding:var(--ajeito-space-2);background:var(--ajeito-bg-control);border-radius:var(--ajeito-radius-sm);}.ajeito-apply-plan-head{display:flex;align-items:baseline;gap:var(--ajeito-space-2);min-width:0;}.ajeito-apply-plan-name{flex-shrink:0;max-width:50%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:var(--ajeito-weight-medium);}.ajeito-apply-plan-meta{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:var(--ajeito-text-xs);color:var(--ajeito-text-tertiary);}.ajeito-apply-plan-changes{font-family:var(--ajeito-font-mono);font-size:var(--ajeito-text-xs);color:var(--ajeito-text-secondary);overflow-wrap:anywhere;}.ajeito-apply-plan-more{padding:0 var(--ajeito-space-2);font-size:var(--ajeito-text-xs);color:var(--ajeito-text-tertiary);}.ajeito-apply-lock-help{margin:0;font-size:var(--ajeito-text-xs);line-height:1.45;color:var(--ajeito-text-tertiary);}.ajeito-apply-lock-actions{display:flex;justify-content:flex-end;}@media (prefers-reduced-motion:reduce){.ajeito-apply-lock-spinner{animation:none;border-color:var(--ajeito-accent-glow);opacity:0.7;}}.ajeito-instance-outline{position:fixed;display:none;pointer-events:none;border:1px dashed rgba(96,165,250,0.55);border-radius:2px;z-index:14;}`;
const REFERENCE_GUIDE_STYLES = `
.ajeito-reference-guides{position:absolute;inset:0;overflow:clip;z-index:5;pointer-events:none;--ajeito-reference-ink:#67e8f9;}.ajeito-reference-ruler{position:absolute;display:block;padding:0;border:0;background-color:var(--ajeito-bg-surface);background-repeat:repeat;color:var(--ajeito-text-secondary);font:var(--ajeito-text-xs)/1 var(--ajeito-font-mono);overflow:hidden;pointer-events:auto;touch-action:none;user-select:none;}.ajeito-reference-ruler--y{inset:0 0 auto var(--ajeito-ruler-size);height:var(--ajeito-ruler-size);border-bottom:1px solid var(--ajeito-border-default);background-image:linear-gradient(to right,var(--ajeito-text-secondary) 1px,transparent 1px);background-size:10px 5px;background-position:var(--ajeito-ruler-position,0px) bottom;background-repeat:repeat-x;cursor:ns-resize;}.ajeito-reference-ruler--x{inset:var(--ajeito-ruler-size) auto 0 0;width:var(--ajeito-ruler-size);border-right:1px solid var(--ajeito-border-default);background-image:linear-gradient(to bottom,var(--ajeito-text-secondary) 1px,transparent 1px);background-size:5px 10px;background-position:right var(--ajeito-ruler-position,0px);background-repeat:repeat-y;cursor:ew-resize;}.ajeito-reference-ruler>span{position:absolute;inset:0;pointer-events:none;}.ajeito-reference-ruler>span>span{position:absolute;}.ajeito-reference-ruler--y>span>span{top:4px;left:var(--ajeito-ruler-position);padding-left:3px;border-left:1px solid currentColor;}.ajeito-reference-ruler--x>span>span{top:var(--ajeito-ruler-position);left:4px;padding-top:3px;border-top:1px solid currentColor;writing-mode:vertical-rl;}.ajeito-reference-guide{position:absolute;}.ajeito-reference-guide--x{inset:0 auto 0 var(--ajeito-guide-position);border-left:1px dashed var(--ajeito-reference-ink);box-shadow:1px 0 #0f172a80;}.ajeito-reference-guide--y{inset:var(--ajeito-guide-position) 0 auto 0;border-top:1px dashed var(--ajeito-reference-ink);box-shadow:0 1px #0f172a80;}.ajeito-reference-marker{position:absolute;inset:0 auto auto 0;padding:0;border:0;border-radius:var(--ajeito-radius-sm);background:#164e63;color:var(--ajeito-reference-ink);touch-action:none;pointer-events:auto;}.ajeito-reference-guide--x .ajeito-reference-marker{width:18px;height:var(--ajeito-ruler-size);transform:translateX(-50%);cursor:ew-resize;}.ajeito-reference-guide--y .ajeito-reference-marker{width:var(--ajeito-ruler-size);height:18px;transform:translateY(-50%);cursor:ns-resize;}.ajeito-reference-marker::before{content:'';position:absolute;inset:7px;background:currentColor;}.ajeito-reference-marker::after{content:attr(data-position-label);display:none;position:absolute;left:100%;top:100%;padding:3px 5px;border-radius:var(--ajeito-radius-sm);background:#164e63;color:#ecfeff;white-space:nowrap;font:var(--ajeito-text-xs)/1 var(--ajeito-font-mono);pointer-events:none;}.ajeito-reference-marker:is(:hover,:focus-visible,[data-dragging])::after{display:block;}.ajeito-reference-guides button:focus-visible{outline:2px solid var(--ajeito-reference-ink);outline-offset:-2px;}`;
const LAYOUT_EDITOR_STYLES = `
.ajeito-grid-lines{position:absolute;inset:0;overflow:clip;z-index:4;pointer-events:none;}.ajeito-grid-line{position:absolute;border:0;padding:0;background:transparent;color:var(--ajeito-reference-ink,#67e8f9);pointer-events:auto;touch-action:none;}.ajeito-grid-line::after{content:'';position:absolute;background:currentColor;}.ajeito-grid-line:hover,.ajeito-grid-line:focus-visible{color:var(--ajeito-text-primary);}.ajeito-grid-line--column{width:12px;margin-left:-6px;cursor:col-resize;}.ajeito-grid-line--column::after{inset:0 5px;}.ajeito-grid-line--row{height:12px;margin-top:-6px;cursor:row-resize;}.ajeito-grid-line--row::after{inset:5px 0;}.ajeito-drop-line.ajeito-drop-line--cell{box-sizing:border-box;border:2px solid #67e8f9;background:rgb(103 232 249 / 14%);box-shadow:none;}.ajeito-container-guide{position:fixed;display:grid;overflow:clip;pointer-events:none;z-index:3;}.ajeito-container-guide>i{background-color:rgb(103 232 249 / 12%);outline:1px solid rgb(103 232 249 / 55%);outline-offset:-1px;}.ajeito-layout-actions{display:flex;flex-wrap:wrap;gap:6px;}.ajeito-design-fields{display:grid;gap:8px;}.ajeito-design-fields .ajeito-prop{min-width:0;}.ajeito-design-fields select{max-width:100%;}.ajeito-design-form{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:6px;align-items:end;}.ajeito-design-form textarea{min-height:var(--ajeito-control-h);resize:vertical;}.ajeito-design-checkbox{display:flex;align-items:center;gap:6px;}.ajeito-screen-preview{position:fixed;inset:0;box-sizing:border-box;width:100%;height:100%;max-width:none;max-height:none;margin:0;padding:0;border:0;display:grid;color:var(--ajeito-text-primary);grid-template-rows:auto minmax(0,1fr);background:var(--ajeito-bg-surface);pointer-events:auto;}.ajeito-screen-preview-controls{display:flex;flex-wrap:wrap;align-items:center;gap:8px;padding:8px 12px;}.ajeito-screen-preview-area{position:relative;overflow:auto;background:var(--ajeito-bg-base);}.ajeito-screen-preview-frame{display:block;height:100%;border:0;background:white;margin-inline:auto;}.ajeito-screen-preview:not([open]){display:none;}`;
function composeIsolatedStylesheet() {
const parts = [
BASE_STYLES,
OVERLAYS_HUD_STYLES,
ACCORDIONS_PALETTE_STYLES,
DEVMODE_TOOLBAR_TOASTS_STYLES,
CANVAS_TOOLS_STYLES,
REFERENCE_GUIDE_STYLES,
LAYOUT_EDITOR_STYLES,
APPLY_LOCK_STYLES,
];
return '\n' + parts.map((part) => part.slice(1)).join('') + '    ';
}
class ShadowHost {
hostElement;
shadowRoot;
overlayLayer;
uiLayer;
toastContainer;
constructor() {
const existing = document.getElementById('ajeito-root');
if (existing) {
existing.remove();
}
this.hostElement = document.createElement('div');
this.hostElement.id = 'ajeito-root';
this.hostElement.setAttribute('data-ajeito-ignore', 'true');
Object.assign(this.hostElement.style, {
position: 'fixed',
inset: '0',
width: '100vw',
height: '100vh',
pointerEvents: 'none',
zIndex: '2147483647',
margin: '0',
padding: '0',
border: 'none',
background: 'transparent',
});
this.shadowRoot = this.hostElement.attachShadow({ mode: 'open' });
const styleEl = document.createElement('style');
styleEl.textContent = ShadowHost.getIsolatedStylesheet();
this.shadowRoot.appendChild(styleEl);
const datalistContainer = document.createElement('div');
datalistContainer.innerHTML = SessionStore.generateTailwindColorDatalistHtml('ajeito-tailwind-palette');
if (datalistContainer.firstElementChild) {
this.shadowRoot.appendChild(datalistContainer.firstElementChild);
}
this.overlayLayer = document.createElement('div');
this.overlayLayer.className = 'ajeito-overlay-layer';
this.uiLayer = document.createElement('div');
this.uiLayer.className = 'ajeito-ui-layer';
this.toastContainer = document.createElement('div');
this.toastContainer.className = 'ajeito-toast-container';
this.toastContainer.setAttribute('aria-live', 'polite');
this.shadowRoot.appendChild(this.overlayLayer);
this.shadowRoot.appendChild(this.uiLayer);
this.shadowRoot.appendChild(this.toastContainer);
document.documentElement.appendChild(this.hostElement);
}
getShadowRoot() {
return this.shadowRoot;
}
getOverlayLayer() {
return this.overlayLayer;
}
getUILayer() {
return this.uiLayer;
}
showToast(message, variant = 'info', durationMs = 3200) {
const kind = variant === 'warn' ? 'warning' : variant;
const toast = document.createElement('div');
toast.className = `ajeito-toast ajeito-toast--${kind}`;
toast.setAttribute('role', kind === 'error' || kind === 'warning' ? 'alert' : 'status');
const icon = document.createElement('span');
icon.className = 'ajeito-toast-icon';
icon.setAttribute('aria-hidden', 'true');
icon.innerHTML = ShadowHost.getToastIcon(kind);
const text = document.createElement('span');
text.className = 'ajeito-toast-message';
text.textContent = message;
toast.appendChild(icon);
toast.appendChild(text);
this.toastContainer.appendChild(toast);
requestAnimationFrame(() => {
toast.classList.add('ajeito-toast--visible');
});
setTimeout(() => {
toast.classList.remove('ajeito-toast--visible');
setTimeout(() => toast.remove(), 220);
}, durationMs);
}
static getToastIcon(kind) {
switch (kind) {
case 'success':
return AjeitoIcons.checkCircle2(14);
case 'warning':
return AjeitoIcons.alertTriangle(14);
case 'error':
return AjeitoIcons.alertCircle(14);
default:
return AjeitoIcons.info(14);
}
}
destroy() {
this.hostElement.remove();
}
static getIsolatedStylesheet() {
return composeIsolatedStylesheet();
}
}
const CONFIRMATION_MS = 10 * 60 * 1000;
const START_CONFIRMATION_MS = 30 * 1000;
const PHASE_ORDER = [
'queued',
'delivered',
'working',
'done',
'failed'
];
const APPLY_PHASE_LABELS = {
sending: 'Enviando',
queued: 'Na fila',
delivered: 'Aguardando início da aplicação',
working: 'Aplicando',
done: 'Concluído',
failed: 'Falhou',
uncertain: 'Sem confirmação'
};
function confirmationDeadline(item, phase = item.phase, expiresAt = item.expiresAt) {
switch(phase){
case 'queued':
return expiresAt ?? item.startedAt + CONFIRMATION_MS;
case 'delivered':
return (item.deliveryAt ?? item.startedAt) + START_CONFIRMATION_MS;
case 'working':
return (item.workingAt ?? item.deliveryAt ?? item.startedAt) + CONFIRMATION_MS;
default:
return Infinity;
}
}
function confirmationExpiredMessage(phase) {
if (phase === 'delivered') {
return 'O pedido chegou ao terminal, mas o agente ainda não confirmou o início. Você pode recuperar ou copiar o pedido.';
}
return 'O prazo de acompanhamento terminou. Você pode recuperar ou copiar o pedido.';
}
class ApplyAttempts {
store;
serverUrl;
onChange;
attempts = [];
queue = null;
deadline;
constructor(store, serverUrl, onChange) {
this.store = store;
this.serverUrl = serverUrl;
this.onChange = onChange;
}
get key() {
return `${this.store.getStorageKey()}:envios`;
}
save(attempts = this.attempts) {
try {
sessionStorage.setItem(this.key, JSON.stringify(attempts));
return true;
} catch  {
return false;
}
}
restore() {
try {
const raw = JSON.parse(sessionStorage.getItem(this.key) || '[]');
if (Array.isArray(raw)) this.attempts = raw.filter((item)=>item && typeof item.id === 'string');
} catch  {}
for (const attempt of this.attempts){
if (attempt.phase === 'sending') attempt.phase = 'uncertain';
}
this.changed();
}
changed(attempt) {
this.save();
this.onChange(attempt);
clearTimeout(this.deadline);
const next = Math.min(...this.attempts.map((item)=>confirmationDeadline(item)));
if (Number.isFinite(next)) {
this.deadline = setTimeout(()=>{
const at = Date.now();
for (const item of this.attempts){
if (at >= confirmationDeadline(item)) {
this.markUncertain(item, confirmationExpiredMessage(item.phase));
}
}
}, Math.max(0, next - Date.now()));
}
}
markUncertain(item, message) {
if (item.phase === 'uncertain' && item.message === message) return;
item.phase = 'uncertain';
item.message = message;
this.changed(item);
}
handleStatus(event) {
if (event?.attemptId && event.phase === 'queued' && event.expiresAt && event.expiresAt > Date.now()) {
this.queue = {
attemptId: event.attemptId,
expiresAt: event.expiresAt
};
} else if (event?.attemptId === this.queue?.attemptId) {
this.queue = null;
}
const item = this.attempts.find((attempt)=>attempt.id === event?.attemptId);
const phase = event?.phase;
if (!item || !phase || !PHASE_ORDER.includes(phase)) return false;
if (event.sessionId && event.sessionId !== item.sessionId) return false;
if (item.phase === 'done' || item.phase === 'failed') return true;
if (PHASE_ORDER.indexOf(phase) < PHASE_ORDER.indexOf(item.phase)) return true;
if (phase === 'queued' && (item.deliveryAt !== undefined || item.workingAt !== undefined) || phase === 'delivered' && item.workingAt !== undefined) return true;
const now = Date.now();
if (phase === 'delivered') item.deliveryAt ??= event.at ?? now;
if (phase === 'working') item.workingAt ??= event.at ?? now;
if (now >= confirmationDeadline(item, phase, event.expiresAt)) {
this.markUncertain(item, confirmationExpiredMessage(phase));
return true;
}
if (item.phase === phase && item.message === event.message && item.expiresAt === event.expiresAt && item.automatic === event.automatic) return true;
item.phase = phase;
item.message = event.message;
item.expiresAt = event.expiresAt;
item.automatic = event.automatic;
if (phase === 'done') item.payload = null;
if (phase !== 'queued' && this.queue?.attemptId === item.id) this.queue = null;
this.changed(item);
return true;
}
release(id) {
const item = this.attempts.find((attempt)=>attempt.id === id);
if (!item) return;
item.released = true;
this.changed(item);
}
async refresh() {
const pending = this.attempts.filter((item)=>item.payload && item.phase !== 'failed');
const ids = pending.map((item)=>item.id);
if (!ids.length) ids.push('');
await Promise.all(ids.map(async (id, index)=>{
try {
const response = await fetch(`${this.serverUrl}/apply-status?attemptId=${encodeURIComponent(id)}`, {
signal: AbortSignal.timeout(2500)
});
if (!response.ok) return;
const data = await response.json();
if (index === 0) this.queue = data.queue ?? null;
if (data.status && data.status.attemptId === id) {
const item = pending[index];
this.handleStatus(data.status);
if (item?.payload) this.onChange(item);
} else {
const item = pending[index];
if (item && item.phase !== 'sending' && item.phase !== 'uncertain' && item.phase !== 'done' && item.phase !== 'failed') {
this.markUncertain(item, 'O servidor não tem mais o resultado desta tentativa.');
}
}
} catch  {}
}));
return this.queue?.expiresAt && this.queue.expiresAt > Date.now() ? this.queue : null;
}
async submit(draft, replace) {
if (this.attempts.some((item)=>item.phase === 'sending')) return false;
const id = crypto.randomUUID?.() ?? Array.from(crypto.getRandomValues(new Uint8Array(16)), (n)=>n.toString(16).padStart(2, '0')).join('');
const payload = JSON.parse(JSON.stringify({
...draft,
attemptId: id
}));
const item = {
id,
payload,
sessionId: payload.sessionId,
startedAt: Date.now(),
phase: 'sending'
};
const nextAttempts = [
item,
...this.attempts.filter((entry)=>entry.payload)
];
if (!this.save(nextAttempts)) return false;
this.attempts = nextAttempts;
this.store.detachApplyDraft(payload);
this.changed(item);
try {
const url = new URL(`${this.serverUrl}/apply`);
if (replace) url.searchParams.set('replace', replace);
const response = await fetch(url, {
method: 'POST',
headers: {
'Content-Type': 'application/json'
},
body: JSON.stringify(payload),
signal: AbortSignal.timeout(2500)
});
if (response.ok) {
item.acceptedAt = Date.now();
this.save();
}
if (item.phase === 'done' || item.phase === 'failed') return true;
if (!response.ok) {
if (response.status >= 500) throw new Error('Resposta inconclusiva.');
item.phase = 'failed';
item.message = response.status === 409 ? 'Já existe outro pedido na fila. Recupere este lote para revisar e confirmar a substituição.' : 'O servidor recusou o envio. Você pode recuperar ou copiar o pedido.';
this.changed(item);
return true;
}
const data = await response.json();
if (data?.status?.attemptId === id && this.handleStatus(data.status)) return true;
if (item.phase === 'sending') this.markUncertain(item, 'O servidor aceitou o pedido sem informar o identificador da tentativa.');
} catch  {
if (item.phase === 'sending') {
this.markUncertain(item, 'A resposta do envio não chegou. O agente pode ter recebido o pedido.');
void this.refresh();
}
}
return true;
}
}
 
const APPLY_PLAN_MAX_ITEMS = 6;
const MAX_CHANGES_PER_ITEM = 3;
const PROP_LABELS = {
backgroundColor: 'fundo',
color: 'cor',
borderColor: 'cor da borda',
fontSize: 'fonte',
fontWeight: 'peso',
fontFamily: 'família',
lineHeight: 'entrelinha',
letterSpacing: 'espaço entre letras',
borderRadius: 'raio',
borderWidth: 'borda',
opacity: 'opacidade',
width: 'largura',
height: 'altura',
textAlign: 'alinhamento',
};
const STATE_LABELS = {
hover: 'hover',
focus: 'foco',
active: 'ativo',
open: 'aberto',
disabled: 'desativado',
};
const STRUCTURE_LABELS = {
insert: 'inserir elemento', duplicate: 'duplicar elemento', remove: 'remover elemento',
wrap: 'envolver em container', move: 'mover elemento',
};
function kebab(prop) {
return prop.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);
}
function toHex(n) {
return Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0');
}
function compactCssValue(value) {
let v = String(value ?? '').trim().replace(/\s+/g, ' ');
const rgb = /^rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)(?:\s*[,/]\s*([\d.]+%?))?\s*\)$/i.exec(v);
if (rgb) {
const alpha = rgb[4];
const a = alpha === undefined ? 1 : alpha.endsWith('%') ? parseFloat(alpha) / 100 : parseFloat(alpha);
v = `#${toHex(+rgb[1])}${toHex(+rgb[2])}${toHex(+rgb[3])}${a < 1 ? toHex(a * 255) : ''}`;
}
if (!v) return '—';
return v.length > 18 ? `${v.slice(0, 17)}…` : v;
}
function describeDiff(prop, diff, statePrefix = '') {
if (!diff || diff.isPreloaded) return null;
const before = String(diff.before ?? '');
const after = String(diff.after ?? '');
if (before === after) return null;
const label = `${statePrefix}${PROP_LABELS[prop] || kebab(prop)}`;
const px = /^(-?[\d.]+)px$/;
const b = px.exec(before.trim());
const a = px.exec(after.trim());
if (b && a) return `${label} ${b[1]}→${a[1]}px`;
return `${label} ${compactCssValue(before)}→${compactCssValue(after)}`;
}
function summarizeRecordChanges(rec) {
const parts = [];
for (const [prop, diff] of Object.entries(rec.styleDiff || {})) {
const d = describeDiff(prop, diff);
if (d) parts.push(d);
}
for (const [state, branch] of Object.entries(rec.cascadeDiffs || {})) {
if (state === 'default' || !branch) continue;
for (const [prop, diff] of Object.entries(branch)) {
const d = describeDiff(prop, diff, `${STATE_LABELS[state] || state}: `);
if (d) parts.push(d);
}
}
if (rec.textDiff?.changed) {
const text = String(rec.textDiff.current || '').trim().replace(/\s+/g, ' ');
parts.push(`texto "${text.length > 24 ? `${text.slice(0, 23)}…` : text}"`);
}
if (rec.layoutAction?.type === 'reorder-in-parent') parts.push('nova ordem');
for (const action of rec.structureActions || []) parts.push(STRUCTURE_LABELS[action.type]);
for (const change of rec.componentPropsDiff || []) parts.push(`${change.prop} ${shortComponentValue(change.before)}→${shortComponentValue(change.after)}`);
if (parts.length === 0) return 'ajustes visuais';
const shown = parts.slice(0, MAX_CHANGES_PER_ITEM).join(', ');
return parts.length > MAX_CHANGES_PER_ITEM ? `${shown} +${parts.length - MAX_CHANGES_PER_ITEM}` : shown;
}
function componentValue(value) {
if (value === null) return 'padrão';
if (typeof value === 'boolean') return value ? 'sim' : 'não';
return value || 'vazio';
}
function shortComponentValue(value) {
const label = componentValue(value).replace(/\s+/g, ' ');
return label.length > 24 ? `${label.slice(0, 23)}…` : label;
}
function shortFile(rec) {
const frame = rec.componentStack && rec.componentStack[0];
if (!frame || !frame.fileName) return null;
const base = String(frame.fileName).split(/[\\/]/).pop() || String(frame.fileName);
return frame.lineNumber ? `${base}:${frame.lineNumber}` : base;
}
function buildApplyPlan(payload, expanded = false) {
const mods = Array.isArray(payload?.modifications) ? payload.modifications : [];
const items = (expanded ? mods : mods.slice(0, APPLY_PLAN_MAX_ITEMS)).map((rec) => {
const frame = rec.componentStack && rec.componentStack[0];
return {
component: (frame && frame.componentName) || `<${rec.tagName || 'elemento'}>`,
scope: resolveEffectiveScope(rec).label,
file: shortFile(rec),
changes: summarizeRecordChanges(rec),
...(expanded ? { details: describeReviewDetails(rec) } : {}),
};
});
return { items, more: Math.max(0, mods.length - items.length) };
}
function describeReviewDetails(rec) {
const details = [];
const branches = { ...rec.cascadeDiffs, default: rec.styleDiff };
for (const [state, diffs] of Object.entries(branches)) {
for (const [prop, diff] of Object.entries(diffs || {})) {
if (!diff || diff.isPreloaded || diff.before === diff.after) continue;
details.push(`${STATE_LABELS[state] || (state === 'default' ? 'Padrão' : state)} · ${PROP_LABELS[prop] || kebab(prop)} · ${diff.before || '—'} → ${diff.after || '—'}`);
}
}
if (rec.textDiff?.changed) details.push(`Padrão · texto · ${rec.textDiff.original} → ${rec.textDiff.current}`);
for (const change of rec.componentPropsDiff || []) {
details.push(`Componente · ${change.prop} · ${componentValue(change.before)} → ${componentValue(change.after)}`);
}
if (rec.layoutAction) details.push(`Padrão · posição · ${rec.layoutAction.previousIndex + 1} → ${rec.layoutAction.newIndex + 1}`);
for (const action of rec.structureActions || []) {
const target = action.targets.join(', ') || (action.tag ? `<${action.tag}>` : '');
details.push([STRUCTURE_LABELS[action.type], target, action.parent, action.before && `antes de ${action.before}`, action.text]
.filter(Boolean).join(' · '));
}
if (rec.accessibilityCheck?.wcagLevel === 'FAIL') details.push(`Contraste abaixo de AA (${rec.accessibilityCheck.contrastRatio}:1)`);
if (rec.boundaryContext?.warning) details.push(rec.boundaryContext.warning);
for (const dimension of [rec.geometryDiff?.width, rec.geometryDiff?.height]) {
const warning = dimension?.responsiveGuard?.warningNote;
if (warning) details.push(warning);
}
return details;
}
function renderApplyPlanHtml(plan) {
if (!plan.items.length) return '';
const lis = plan.items
.map((it) => {
const meta = [it.scope, it.file].filter(Boolean).map((m) => escapeHtmlLabel(m)).join(' · ');
return `<li class="ajeito-apply-plan-item"><div class="ajeito-apply-plan-head"><span class="ajeito-apply-plan-name">${escapeHtmlLabel(
it.component
)}</span><span class="ajeito-apply-plan-meta">${meta}</span></div><div class="ajeito-apply-plan-changes">${escapeHtmlLabel(
it.changes
)}</div>${it.details?.length ? `<details><summary>Ver mudanças</summary><ul>${it.details.map((detail) => `<li>${escapeHtmlLabel(detail)}</li>`).join('')}</ul></details>` : ''}</li>`;
})
.join('');
const more = plan.more > 0 ? `<li class="ajeito-apply-plan-more">e mais ${plan.more}</li>` : '';
return lis + more;
}
const SELECT_ELEMENT_HINT = 'Clique em um elemento ou abra Camadas (Alt+L) para selecioná-lo.';
class TopBarBridge {
uiLayer;
store;
callbacks;
barEl;
statusEl;
moreEl;
dialog;
dialogTrigger = '';
editModeEnabled = true;
layersOpen = false;
multiSelectEnabled = false;
sseConnected = false;
agentListeners = null;
automatic = false;
agentMessage = '';
hasSelection = false;
submitting = false;
checkingQueue = false;
applyLocked = false;
tracker;
constructor(uiLayer, store, callbacks, serverUrl = 'http://localhost:4747') {
this.uiLayer = uiLayer;
this.store = store;
this.callbacks = callbacks;
this.statusEl = document.createElement('div');
this.statusEl.className = 'ajeito-send-status';
this.barEl = document.createElement('div');
this.barEl.className = 'ajeito-topbar';
this.barEl.setAttribute('role', 'toolbar');
this.barEl.setAttribute('aria-label', 'Ajeito');
this.moreEl = document.createElement('div');
this.moreEl.className = 'ajeito-send-more';
this.moreEl.id = 'ajeito-more-actions';
this.moreEl.hidden = true;
this.dialog = document.createElement('dialog');
this.dialog.className = 'ajeito-send-dialog';
this.dialog.setAttribute('aria-labelledby', 'ajeito-send-dialog-title');
this.dialog.setAttribute('data-ajeito-scroll', 'true');
this.dialog.addEventListener('close', ()=>this.focusControl(this.dialogTrigger));
this.uiLayer.append(this.statusEl, this.barEl, this.moreEl, this.dialog);
this.tracker = new ApplyAttempts(this.store, serverUrl, (attempt)=>{
this.render();
if (attempt && (!this.submitting || attempt.phase === 'done' || attempt.phase === 'failed')) {
this.callbacks.onApplyChange?.(attempt);
}
});
this.store.onChange(()=>this.render());
window.visualViewport?.addEventListener('resize', ()=>this.positionToolbar());
window.visualViewport?.addEventListener('scroll', ()=>this.positionToolbar());
this.positionToolbar();
this.render();
}
positionToolbar() {
const viewport = window.visualViewport;
if (!viewport) return;
const center = viewport.offsetLeft + viewport.width / 2;
const offset = window.innerHeight - viewport.offsetTop - viewport.height;
const touch = window.matchMedia?.('(any-pointer: coarse)').matches;
const compact = viewport.width <= (touch ? 920 : 640);
this.barEl.classList.toggle('ajeito-toolbar-compact', compact);
this.moreEl.classList.toggle('ajeito-toolbar-compact', compact);
for (const [el, bottom] of [
[
this.barEl,
12
],
[
this.statusEl,
62
],
[
this.moreEl,
116
]
]){
el.style.left = `${center}px`;
el.style.bottom = `${bottom + Math.max(0, offset)}px`;
el.style.maxWidth = `${Math.max(0, viewport.width - 16)}px`;
}
}
restoreAttempts() {
this.tracker.restore();
if (this.sseConnected) void this.tracker.refresh();
}
handleApplyStatus(event) {
if (this.tracker.handleStatus(event)) return;
if (!event?.attemptId && (event?.phase === 'done' || event?.phase === 'failed') && event.message) {
this.setAgentStatus(event.message);
}
}
ownsAttempt(id) {
return this.tracker.attempts.some((attempt)=>attempt.id === id);
}
releaseApply(id) {
this.tracker.release(id);
}
isEditMode() {
return this.editModeEnabled;
}
isMultiSelectMode() {
return this.editModeEnabled && this.multiSelectEnabled;
}
setLayersOpen(open) {
this.layersOpen = open;
this.barEl.querySelector('#ajeito-btn-layers')?.setAttribute('aria-pressed', String(open));
}
setHasSelection(selected) {
if (selected === this.hasSelection) return;
this.hasSelection = selected;
this.renderStatus();
}
setSSEStatus(connected) {
this.sseConnected = connected;
if (!connected) {
this.agentListeners = null;
this.automatic = false;
} else void this.tracker.refresh();
this.syncConnection();
}
setAgentListeners(count, automatic) {
this.agentListeners = count;
this.automatic = automatic;
this.syncConnection();
}
syncConnection() {
const brand = this.barEl.querySelector('#ajeito-sse-status');
brand?.classList.toggle('ajeito-sse-pill--connected', this.sseConnected);
brand?.classList.toggle('ajeito-sse-pill--idle', this.agentListeners === 0 && !this.automatic);
this.renderStatus();
}
setApplyLocked(locked) {
this.applyLocked = locked;
}
isApplyLocked() {
return this.applyLocked;
}
canShowApplyOverlay() {
return !this.dialog.open && this.moreEl.hidden && !this.submitting && !this.checkingQueue;
}
setAgentStatus(msg) {
this.agentMessage = msg || '';
this.renderStatus();
}
dismissInner() {
if (this.dialog.open) {
this.dialog.close();
return true;
}
if (!this.moreEl.hidden) {
this.toggleMore(false);
return true;
}
return false;
}
renderStatus() {
const attempt = this.tracker.attempts[0];
const connection = !this.sseConnected ? 'Servidor desconectado' : !this.automatic && this.agentListeners === 0 && attempt?.phase !== 'delivered' && attempt?.phase !== 'working' ? 'Agente fora de escuta' : '';
const empty = this.store.getModificationCount() === 0;
const hint = this.editModeEnabled && empty && !attempt ? this.hasSelection ? 'Faça um ajuste para habilitar o envio.' : `${SELECT_ELEMENT_HINT} Faça um ajuste para enviar.` : '';
const phase = attempt ? APPLY_PHASE_LABELS[attempt.phase] : '';
const next = `<span role="status">${[
phase,
connection,
this.agentMessage && !attempt ? this.agentMessage : '',
hint
].filter(Boolean).map(escapeHtmlLabel).join(' · ')}</span>
      ${this.tracker.attempts.length ? '<button type="button" class="ajeito-btn" id="ajeito-apply-history">Envios</button>' : ''}`;
if (this.statusEl.dataset.content === next) return;
const hadFocus = this.getActive()?.id === 'ajeito-apply-history';
this.statusEl.dataset.content = next;
this.statusEl.innerHTML = next;
this.statusEl.querySelector('#ajeito-apply-history')?.addEventListener('click', ()=>this.showHistory());
if (hadFocus) this.focusControl('ajeito-apply-history');
}
render() {
this.editModeEnabled = this.store.isEditMode();
const count = this.store.getModificationCount();
const active = this.getActive();
const focusId = active && this.barEl.contains(active) ? active.id : '';
const noteSelection = active instanceof HTMLInputElement ? [
active.selectionStart,
active.selectionEnd
] : null;
this.barEl.innerHTML = `
      <span class="ajeito-topbar-brand" id="ajeito-sse-status" aria-hidden="true">${AjeitoIcons.sparkles(16)}<span class="ajeito-sse-dot"></span></span>
      <div class="ajeito-topbar-group" role="group" aria-label="Modo">
        <button type="button" class="ajeito-btn ajeito-mode-btn" id="ajeito-btn-mode" aria-pressed="${this.editModeEnabled}">Editar</button>
        <button type="button" class="ajeito-btn ajeito-mode-btn" id="ajeito-btn-mode-interact" aria-pressed="${!this.editModeEnabled}">Interagir</button>
      </div>
      ${this.iconButton('layers', 'Camadas', AjeitoIcons.layers(16), `aria-pressed="${this.layersOpen}"`)}
      ${this.editModeEnabled ? `<button type="button" class="ajeito-btn" id="ajeito-btn-multi-select" aria-label="Selecionar vários elementos"
          aria-pressed="${this.multiSelectEnabled}">Selecionar vários</button>` : ''}
      <div class="ajeito-topbar-group ajeito-topbar-secondary">${this.secondaryButtons()}</div>
      <input type="text" class="ajeito-notes-input ajeito-topbar-secondary" id="ajeito-input-notes" placeholder="Nota para o agente"
        aria-label="Nota para o agente (opcional)" value="${escapeHtmlLabel(this.store.getUserNotes())}">
      <button type="button" class="ajeito-btn" id="ajeito-btn-more" aria-expanded="${!this.moreEl.hidden}" aria-controls="ajeito-more-actions">Mais</button>
      <button type="button" class="ajeito-btn ajeito-badge-counter" id="ajeito-btn-review" aria-label="Revisar alterações (${count})"
        title="Revisar alterações" aria-disabled="${count === 0}">${count}</button>
      <button type="button" class="ajeito-btn ajeito-btn--lg ajeito-btn--primary ajeito-topbar-apply" id="ajeito-btn-apply"
        aria-disabled="${count === 0 || this.submitting}" aria-busy="${this.submitting}">Ajeitar código</button>`;
this.bindSecondary(this.barEl);
this.onClick('mode', ()=>this.setMode(true));
this.onClick('mode-interact', ()=>this.setMode(false));
this.onClick('layers', ()=>this.callbacks.onToggleLayers?.());
this.onClick('multi-select', ()=>{
this.multiSelectEnabled = !this.multiSelectEnabled;
this.barEl.querySelector('#ajeito-btn-multi-select')?.setAttribute('aria-pressed', String(this.multiSelectEnabled));
});
this.onClick('more', ()=>this.toggleMore(this.moreEl.hidden));
this.onClick('review', ()=>this.requestReview(true));
this.onClick('apply', ()=>this.requestReview(false));
this.syncConnection();
const next = this.focusControl(focusId);
if (next instanceof HTMLInputElement && noteSelection) next.setSelectionRange(noteSelection[0], noteSelection[1]);
}
iconButton(id, label, icon, attrs = '', prefix = '') {
return `<button type="button" class="ajeito-icon-btn ajeito-icon-btn--lg" id="ajeito-btn-${prefix}${id}"
      aria-label="${label}" title="${label}" ${attrs}>${icon}</button>`;
}
secondaryButtons(prefix = '') {
const snap = this.store.getDesignFidelity() === 'snap-to-system';
const undo = this.store.canUndo();
const redo = this.store.canRedo();
const clear = undo || redo || this.store.getModificationCount() > 0;
const rows = [
[
'fidelity',
'Encaixar no grid 4/8 px',
AjeitoIcons.magnet(16),
`aria-pressed="${snap}"`
],
[
'parent',
'Selecionar elemento pai',
AjeitoIcons.cornerLeftUp(16),
''
],
[
'undo',
'Desfazer',
AjeitoIcons.rotateCcw(16),
undo ? '' : 'disabled'
],
[
'redo',
'Refazer',
AjeitoIcons.rotateCw(16),
redo ? '' : 'disabled'
],
[
'clear',
'Descartar alterações',
AjeitoIcons.trash2(16),
`aria-disabled="${!clear}"`
]
];
return rows.map(([id, label, icon, attrs])=>prefix ? `<button type="button" class="ajeito-btn" id="ajeito-btn-${prefix}${id}" ${attrs}>${label}</button>` : this.iconButton(id, label, icon, attrs)).join('');
}
onClick(id, listener, root = this.barEl) {
root.querySelector(`#ajeito-btn-${id}`)?.addEventListener('click', listener);
}
bindSecondary(root, prefix = '') {
const bind = (id, fn)=>this.onClick(prefix + id, fn, root);
bind('fidelity', ()=>{
const snap = this.store.getDesignFidelity() === 'snap-to-system';
this.store.setDesignFidelity(snap ? 'exact-pixel' : 'snap-to-system');
root.querySelector(`#ajeito-btn-${prefix}fidelity`)?.setAttribute('aria-pressed', String(!snap));
});
bind('parent', ()=>this.callbacks.onSelectParent());
bind('undo', ()=>{
this.callbacks.onUndo();
if (prefix) this.toggleMore(false);
});
bind('redo', ()=>{
this.callbacks.onRedo();
if (prefix) this.toggleMore(false);
});
bind('clear', ()=>this.confirmDiscard(`ajeito-btn-${prefix}clear`));
const notes = root.querySelector(`#ajeito-input-${prefix}notes`);
notes?.addEventListener('input', ()=>this.store.setUserNotes(notes.value));
}
getActive() {
return this.uiLayer.getRootNode().activeElement;
}
focusControl(id) {
if (!id) return null;
const control = this.uiLayer.querySelector(`#${id}`);
if (!control || control instanceof HTMLButtonElement && control.disabled || !control.getClientRects().length) return null;
control.focus({
preventScroll: true
});
return control;
}
setMode(enabled) {
if (this.editModeEnabled === enabled) return;
if (!enabled) this.multiSelectEnabled = false;
this.store.setEditMode(enabled);
this.callbacks.onToggleEditMode(enabled);
}
toggleMore(open) {
this.moreEl.hidden = !open;
this.barEl.querySelector('#ajeito-btn-more')?.setAttribute('aria-expanded', String(open));
if (!open) {
this.render();
this.focusControl('ajeito-btn-more');
return;
}
this.moreEl.innerHTML = `
      <div class="ajeito-compact-actions">
        <input type="text" class="ajeito-notes-input" id="ajeito-input-more-notes" placeholder="Nota para o agente"
          aria-label="Nota para o agente (opcional)" value="${escapeHtmlLabel(this.store.getUserNotes())}">
        ${this.secondaryButtons('more-')}
      </div>
      ${this.editModeEnabled && this.callbacks.onToggleReferenceGuides ? `<button type="button" class="ajeito-btn" id="ajeito-btn-reference-guides"
        aria-pressed="${Boolean(this.callbacks.areReferenceGuidesEnabled?.())}">Guias de régua</button>` : ''}
      ${this.callbacks.onScreenPreview ? '<button type="button" class="ajeito-btn" id="ajeito-btn-screen-preview">Presets de tela</button>' : ''}
      <button type="button" class="ajeito-btn" id="ajeito-btn-shortcuts">Ações e atalhos</button>
      <button type="button" class="ajeito-btn" id="ajeito-btn-more-close">Fechar</button>`;
this.bindSecondary(this.moreEl, 'more-');
this.onClick('reference-guides', ()=>{
this.callbacks.onToggleReferenceGuides?.();
this.toggleMore(false);
}, this.moreEl);
this.onClick('screen-preview', ()=>{
this.toggleMore(false);
this.callbacks.onScreenPreview?.();
}, this.moreEl);
this.onClick('more-close', ()=>this.toggleMore(false), this.moreEl);
this.onClick('shortcuts', ()=>{
this.toggleMore(false);
this.showDialog('Ações e atalhos', `<ul>
        <li>Alt+L abre ou fecha Camadas. Use setas para navegar e Enter ou Espaço para selecionar.</li>
        <li>Selecionar vários permite adicionar ou remover itens no canvas e em Camadas. Shift+clique e Shift+Enter em Camadas também funcionam.</li>
        <li>Duplo clique edita texto. Enter confirma e Esc cancela.</li>
        <li>No canvas, Shift+Enter seleciona o pai, Enter seleciona o filho e as setas ajustam a posição.</li>
        <li>Ctrl+Z ou Cmd+Z desfaz. Adicione Shift para refazer.</li>
        <li>Em Mais → Guias de régua, arraste da borda superior ou esquerda para criar uma guia. Com a régua focada, Enter também cria. No marcador, use as setas para mover e Delete para remover.</li>
        <li>No HUD → Grid, ative a edição de divisões e arraste ou use as setas. Para mover um item entre células, ative o modo no Grid do item.</li>
        <li>No HUD → Estrutura, escolha Mover para container e selecione o destino no canvas ou em Camadas.</li>
      </ul>`, 'ajeito-btn-more');
}, this.moreEl);
const first = this.moreEl.querySelector('#ajeito-input-more-notes');
(first?.getClientRects().length ? first : this.moreEl.querySelector('#ajeito-btn-reference-guides, #ajeito-btn-shortcuts'))?.focus();
}
showDialog(title, body, trigger) {
this.dialogTrigger = trigger;
this.dialog.innerHTML = `<h2 id="ajeito-send-dialog-title">${escapeHtmlLabel(title)}</h2>${body}
      <button type="button" class="ajeito-btn" data-close>Cancelar</button>`;
this.dialog.querySelector('[data-close]')?.addEventListener('click', ()=>this.dialog.close());
if (!this.dialog.open) this.dialog.showModal();
this.dialog.querySelector('[data-close]')?.focus();
}
confirmDiscard(trigger) {
const count = this.store.getModificationCount();
if (!count && !this.store.canUndo() && !this.store.canRedo()) return;
const pending = this.tracker.attempts.some((item)=>item.payload && item.phase !== 'failed');
this.showDialog('Descartar alterações', `<p>Descartar o rascunho de ${count} ${count === 1 ? 'elemento' : 'elementos'}?</p>
      ${pending ? '<p>O envio em curso continua no agente.</p>' : ''}
      <button type="button" class="ajeito-btn" data-confirm>Descartar alterações</button>`, trigger);
this.dialog.querySelector('[data-confirm]')?.addEventListener('click', ()=>{
this.dialog.close();
if (this.callbacks.onClearSession) this.callbacks.onClearSession();
else this.store.clearSession(true);
});
}
requestReview(explicit) {
if (this.submitting || this.checkingQueue || this.applyLocked || !this.store.getModificationCount()) return;
const payload = structuredClone(this.store.buildPayload());
if (!payload.modifications.length) return;
if (explicit || payload.modifications.some((mod)=>mod.targetScope !== 'instance-only' || mod.structureActions?.length || mod.componentPropsDiff?.length)) {
const queue = this.tracker.queue;
this.review(payload, explicit ? 'ajeito-btn-review' : 'ajeito-btn-apply', queue && queue.expiresAt > Date.now() ? queue : undefined);
} else {
void this.confirmSend(payload, 'ajeito-btn-apply');
}
}
fingerprint(payload) {
const { timestamp: _timestamp, ...changes } = payload;
return JSON.stringify(changes);
}
review(payload, trigger, queue, updated = false) {
const plan = buildApplyPlan(payload, true);
this.showDialog('Revisar alterações', `
      ${updated ? '<p role="status">O rascunho mudou. Confira a versão atual.</p>' : ''}
      ${queue ? '<p>Já existe um pedido na fila. Enviar este lote substitui o pedido que aguarda o agente.</p>' : ''}
      <p>${plan.items.length} ${plan.items.length === 1 ? 'elemento com alterações' : 'elementos com alterações'}</p>
      ${payload.userNotes ? `<p>Nota para o agente · ${escapeHtmlLabel(payload.userNotes)}</p>` : ''}
      ${plan.items.length > 1 ? '<button type="button" class="ajeito-btn" data-expand>Mostrar todos os detalhes</button>' : ''}
      <ul class="ajeito-apply-plan-list">${renderApplyPlanHtml(plan)}</ul>
      <button type="button" class="ajeito-btn ajeito-btn--primary" data-confirm>${queue ? 'Substituir e enviar' : 'Confirmar envio'}</button>`, trigger);
this.dialog.querySelector('[data-confirm]')?.addEventListener('click', ()=>void this.confirmSend(payload, trigger, queue));
this.dialog.querySelector('[data-expand]')?.addEventListener('click', ()=>{
for (const details of this.dialog.querySelectorAll('details'))details.open = true;
});
}
async confirmSend(reviewed, trigger, replacement) {
if (this.submitting || this.checkingQueue) return;
this.checkingQueue = true;
const dialogWasOpen = this.dialog.open;
const queue = await this.tracker.refresh();
this.checkingQueue = false;
if (dialogWasOpen && !this.dialog.open) return;
const current = structuredClone(this.store.buildPayload());
if (!current.modifications.length) {
if (this.dialog.open) this.dialog.close();
return;
}
const changed = this.fingerprint(reviewed) !== this.fingerprint(current);
if (changed || queue && queue.attemptId !== replacement?.attemptId) {
this.review(current, trigger, queue ?? undefined, changed);
return;
}
if (this.dialog.open) this.dialog.close();
const alerts = this.store.countContrastAlerts(current);
if (alerts) this.callbacks.onToast(`Contraste abaixo de AA em ${alerts} ${alerts === 1 ? 'elemento' : 'elementos'}.`, 'warning', 4000);
this.submitting = true;
this.render();
try {
if (!await this.tracker.submit(current, replacement?.attemptId)) {
this.callbacks.onToast('O navegador não conseguiu guardar uma cópia recuperável do pedido.', 'error');
this.showCopy(current, trigger);
}
} finally{
this.submitting = false;
this.render();
const latest = this.tracker.attempts[0];
if (latest) this.callbacks.onApplyChange?.(latest);
}
}
submitPayloadToAgent() {
this.requestReview(false);
}
showHistory() {
const trigger = 'ajeito-apply-history';
this.showDialog('Envios', this.tracker.attempts.map((item, i)=>`<section class="ajeito-send-entry">
      <h3>${APPLY_PHASE_LABELS[item.phase]} · ${escapeHtmlLabel(new Date(item.startedAt).toLocaleTimeString('pt-BR'))}</h3>
      ${item.message ? `<p>${escapeHtmlLabel(item.message)}</p>` : ''}
      ${item.expiresAt ? `<p>Fila até ${escapeHtmlLabel(new Date(item.expiresAt).toLocaleTimeString('pt-BR'))}</p>` : ''}
      ${item.phase === 'queued' && !item.automatic ? '<p>No chat do projeto, envie <strong>aplica o ajeito</strong> para retomar este envio.</p>' : ''}
      ${item.payload ? `<button type="button" class="ajeito-btn" data-copy="${i}">Copiar alterações</button>
        ${[
'uncertain',
'failed'
].includes(item.phase) ? `<button type="button" class="ajeito-btn" data-recover="${i}">Recuperar alterações</button>` : ''}
        <details><summary>Ver alterações</summary><ul class="ajeito-apply-plan-list">${renderApplyPlanHtml(buildApplyPlan(item.payload, true))}</ul></details>` : ''}
      </section>`).join(''), trigger);
const snapshots = [
...this.tracker.attempts
];
for (const button of this.dialog.querySelectorAll('[data-copy], [data-recover]')){
const item = snapshots[Number(button.dataset.copy ?? button.dataset.recover)];
button.addEventListener('click', ()=>{
if (!item.payload) return;
if (button.dataset.copy !== undefined) void this.copy(item.payload, trigger);
else {
const result = this.store.recoverApplyDraft(item.payload);
this.dialog.close();
this.callbacks.onToast(result.skipped ? 'Os ajustes mais recentes foram preservados. O lote original segue disponível em Envios.' : 'Alterações recuperadas no rascunho.', 'info', 5000);
}
});
}
}
copyText(payload) {
return [
'Aplique este payload do Ajeito no código-fonte.',
'```json',
JSON.stringify(payload, null, 2),
'```'
].join('\n');
}
async copy(payload, trigger) {
try {
await navigator.clipboard.writeText(this.copyText(payload));
this.callbacks.onToast('Alterações copiadas.', 'success');
} catch  {
this.showCopy(payload, trigger);
}
}
showCopy(payload, trigger) {
this.showDialog('Copiar alterações', '<p>Selecione o texto abaixo e use Ctrl+C ou Cmd+C.</p><textarea readonly aria-label="Alterações para copiar"></textarea>', trigger);
const text = this.dialog.querySelector('textarea');
if (!text) return;
text.value = this.copyText(payload);
text.focus();
text.select();
}
}
const CORNER_CONFIGS = {
nw: { cssProp: 'borderTopLeftRadius', twPrefix: 'rounded-tl', label: 'sup. esq.' },
ne: { cssProp: 'borderTopRightRadius', twPrefix: 'rounded-tr', label: 'sup. dir.' },
se: { cssProp: 'borderBottomRightRadius', twPrefix: 'rounded-br', label: 'inf. dir.' },
sw: { cssProp: 'borderBottomLeftRadius', twPrefix: 'rounded-bl', label: 'inf. esq.' },
};
const PADDING_SIDE_LABELS = {
top: 'superior',
right: 'direita',
bottom: 'inferior',
left: 'esquerda',
};
const TAILWIND_RADIUS_MAP = {
0: 'rounded-none',
2: 'rounded-sm',
4: 'rounded',
6: 'rounded-md',
8: 'rounded-lg',
12: 'rounded-xl',
16: 'rounded-2xl',
24: 'rounded-3xl',
9999: 'rounded-full',
};
function getCornerTailwindIntent(twPrefix, px) {
const map = {
0: `${twPrefix}-none`,
2: `${twPrefix}-sm`,
4: `${twPrefix}`,
6: `${twPrefix}-md`,
8: `${twPrefix}-lg`,
12: `${twPrefix}-xl`,
16: `${twPrefix}-2xl`,
24: `${twPrefix}-3xl`,
};
if (px >= 48 || px >= 9990) return `${twPrefix}-full`;
if (map[px]) return map[px];
return `${twPrefix}-[${px}px]`;
}
function parseRadiusPx(raw, rect) {
const token = String(raw || '0').trim().split(/\s+/)[0];
const n = parseFloat(token) || 0;
if (token.endsWith('%')) return (n / 100) * Math.min(rect.width, rect.height);
return n;
}
const RADIUS_SNAP_STEPS = [0, 2, 4, 6, 8, 12, 16, 24, 32];
function snapRadiusToScale(px) {
if (px > 32) return Math.round(px / 8) * 8;
let best = RADIUS_SNAP_STEPS[0];
for (const step of RADIUS_SNAP_STEPS) {
if (Math.abs(step - px) < Math.abs(best - px)) best = step;
}
return best;
}
class GizmoHandles {
overlayLayer;
store;
onAfterChange;
containerEl;
paddingShadeEl;
tooltipPill;
radiusDots;
paddingBars;
selectedElement = null;
isDraggingGizmo = false;
constructor(overlayLayer, store, onAfterChange) {
this.overlayLayer = overlayLayer;
this.store = store;
this.onAfterChange = onAfterChange;
this.containerEl = document.createElement('div');
this.containerEl.className = 'ajeito-gizmo-layer';
this.paddingShadeEl = document.createElement('div');
this.paddingShadeEl.className = 'ajeito-padding-shade';
this.containerEl.appendChild(this.paddingShadeEl);
this.tooltipPill = document.createElement('div');
this.tooltipPill.className = 'ajeito-gizmo-pill';
this.containerEl.appendChild(this.tooltipPill);
this.radiusDots = {
nw: this.createRadiusDot('nw'),
ne: this.createRadiusDot('ne'),
se: this.createRadiusDot('se'),
sw: this.createRadiusDot('sw'),
};
this.paddingBars = {
top: this.createPaddingBar('top'),
right: this.createPaddingBar('right'),
bottom: this.createPaddingBar('bottom'),
left: this.createPaddingBar('left'),
};
this.overlayLayer.appendChild(this.containerEl);
let syncPending = false;
const scheduleSync = () => {
if (!this.selectedElement || syncPending) return;
syncPending = true;
requestAnimationFrame(() => {
syncPending = false;
this.syncPositions();
});
};
window.addEventListener('scroll', scheduleSync, { capture: true, passive: true });
window.addEventListener('resize', scheduleSync);
}
setSelectedElement(el) {
this.selectedElement = el;
this.syncPositions();
}
syncPositions() {
const el = this.selectedElement;
if (!el || !document.body.contains(el)) {
this.containerEl.style.display = 'none';
return;
}
const rect = el.getBoundingClientRect();
if (rect.width < 44 || rect.height < 32) {
this.containerEl.style.display = 'none';
return;
}
const clipParent = this.findClippingAncestor(el);
let parentRect = null;
if (clipParent) {
parentRect = clipParent.getBoundingClientRect();
if (
rect.bottom <= parentRect.top ||
rect.top >= parentRect.bottom ||
rect.right <= parentRect.left ||
rect.left >= parentRect.right
) {
this.containerEl.style.display = 'none';
return;
}
}
this.containerEl.style.display = 'block';
this.containerEl.style.top = `${rect.top}px`;
this.containerEl.style.left = `${rect.left}px`;
this.containerEl.style.width = `${rect.width}px`;
this.containerEl.style.height = `${rect.height}px`;
const computed = window.getComputedStyle(el);
const maxRadius = Math.floor(Math.min(rect.width, rect.height) / 2);
const getCornerRadius = (corner) => {
const cfg = CORNER_CONFIGS[corner];
const val = parseRadiusPx((computed)[cfg.cssProp] || computed.borderRadius, rect);
return Math.min(Math.round(val), maxRadius);
};
const rNW = getCornerRadius('nw');
const rNE = getCornerRadius('ne');
const rSE = getCornerRadius('se');
const rSW = getCornerRadius('sw');
const maxInset = Math.max(8, Math.floor(Math.min(rect.width, rect.height) / 2) - 2);
const insetNW = Math.max(8, Math.min(maxInset, rNW + 8));
const insetNE = Math.max(8, Math.min(maxInset, rNE + 8));
const insetSE = Math.max(8, Math.min(maxInset, rSE + 8));
const insetSW = Math.max(8, Math.min(maxInset, rSW + 8));
this.positionDot(this.radiusDots.nw, insetNW, insetNW);
this.positionDot(this.radiusDots.ne, rect.width - insetNE, insetNE);
this.positionDot(this.radiusDots.se, rect.width - insetSE, rect.height - insetSE);
this.positionDot(this.radiusDots.sw, insetSW, rect.height - insetSW);
if (parentRect) {
this.guardDotOverflow(this.radiusDots.nw, rect.left + insetNW, rect.top + insetNW, parentRect);
this.guardDotOverflow(this.radiusDots.ne, rect.left + rect.width - insetNE, rect.top + insetNE, parentRect);
this.guardDotOverflow(this.radiusDots.se, rect.left + rect.width - insetSE, rect.top + rect.height - insetSE, parentRect);
this.guardDotOverflow(this.radiusDots.sw, rect.left + insetSW, rect.top + rect.height - insetSW, parentRect);
} else {
this.radiusDots.nw.style.display = 'block';
this.radiusDots.ne.style.display = 'block';
this.radiusDots.se.style.display = 'block';
this.radiusDots.sw.style.display = 'block';
}
const isDecoupled = !(rNW === rNE && rNE === rSE && rSE === rSW);
this.radiusDots.nw.classList.toggle('ajeito-radius-dot--decoupled', isDecoupled && rNW !== rNE);
this.radiusDots.ne.classList.toggle('ajeito-radius-dot--decoupled', isDecoupled && rNE !== rSE);
this.radiusDots.se.classList.toggle('ajeito-radius-dot--decoupled', isDecoupled && rSE !== rSW);
this.radiusDots.sw.classList.toggle('ajeito-radius-dot--decoupled', isDecoupled && rSW !== rNW);
const pt = Math.max(4, Math.min(rect.height / 2 - 4, parseFloat(computed.paddingTop || '0') || 6));
const pr = Math.max(4, Math.min(rect.width / 2 - 4, parseFloat(computed.paddingRight || '0') || 6));
const pb = Math.max(4, Math.min(rect.height / 2 - 4, parseFloat(computed.paddingBottom || '0') || 6));
const pl = Math.max(4, Math.min(rect.width / 2 - 4, parseFloat(computed.paddingLeft || '0') || 6));
Object.assign(this.paddingBars.top.style, {
top: `${Math.round(pt)}px`,
left: '50%',
transform: 'translateX(-50%)',
});
Object.assign(this.paddingBars.bottom.style, {
bottom: `${Math.round(pb)}px`,
left: '50%',
transform: 'translateX(-50%)',
});
Object.assign(this.paddingBars.left.style, {
left: `${Math.round(pl)}px`,
top: '50%',
transform: 'translateY(-50%)',
});
Object.assign(this.paddingBars.right.style, {
right: `${Math.round(pr)}px`,
top: '50%',
transform: 'translateY(-50%)',
});
}
findClippingAncestor(el) {
let parent = el.parentElement;
while (parent && parent !== document.body && parent !== document.documentElement) {
if (typeof window !== 'undefined' && typeof window.getComputedStyle === 'function') {
try {
const style = window.getComputedStyle(parent);
const overflow = (style.overflow || '') + (style.overflowX || '') + (style.overflowY || '');
if (/(hidden|auto|scroll|clip)/.test(overflow)) {
return parent;
}
} catch {}
}
parent = parent.parentElement;
}
return null;
}
guardDotOverflow(dot, dotAbsX, dotAbsY, parentRect) {
if (
dotAbsX < parentRect.left ||
dotAbsX > parentRect.right ||
dotAbsY < parentRect.top ||
dotAbsY > parentRect.bottom
) {
dot.style.display = 'none';
} else {
dot.style.display = 'block';
}
}
positionDot(dot, x, y) {
dot.style.left = `${Math.round(x - 4.5)}px`;
dot.style.top = `${Math.round(y - 4.5)}px`;
}
createRadiusDot(corner) {
const dot = document.createElement('div');
dot.className = `ajeito-radius-dot ajeito-radius-dot--${corner}`;
dot.dataset.corner = corner;
dot.title = `Raio · arraste para ajustar (Alt: só o canto ${CORNER_CONFIGS[corner].label} · Shift: livre)`;
bindDragStart(dot, (e) => this.startRadiusDrag(e, corner));
this.containerEl.appendChild(dot);
return dot;
}
createPaddingBar(side) {
const bar = document.createElement('div');
const isHorizontal = side === 'top' || side === 'bottom';
bar.className = `ajeito-padding-bar ajeito-padding-bar--${isHorizontal ? 'h' : 'v'}`;
bar.title = `Padding ${PADDING_SIDE_LABELS[side]} · arraste para ajustar (Alt: simétrico · Alt+Shift: 4 lados · Shift: livre)`;
bindDragStart(bar, (e) => this.startPaddingDrag(e, side));
this.containerEl.appendChild(bar);
return bar;
}
startRadiusDrag(e, corner) {
const el = this.selectedElement;
if (!el || this.isDraggingGizmo) return;
e.preventDefault();
e.stopPropagation();
this.isDraggingGizmo = true;
const startX = e.clientX;
const startY = e.clientY;
const computed = window.getComputedStyle(el);
const cornerCfg = CORNER_CONFIGS[corner];
const needsOverflowGuard =
!!el.children && el.children.length > 0 && computed.overflow === 'visible';
let overflowGuarded = false;
const startRect = el.getBoundingClientRect();
const startCornerRadius = parseRadiusPx((computed)[cornerCfg.cssProp], startRect);
const startGlobalRadius = parseRadiusPx(computed.borderRadius, startRect);
this.tooltipPill.style.display = 'block';
const onMove = (moveEvt) => {
const isAlt = moveEvt.altKey || e.altKey;
const startRadius = isAlt
? (startCornerRadius || startGlobalRadius)
: startGlobalRadius;
const dx = (moveEvt.clientX - startX) * (corner.includes('w') ? 1 : -1);
const dy = (moveEvt.clientY - startY) * (corner.includes('n') ? 1 : -1);
const delta = Math.round((dx + dy) / 2);
const isExact = moveEvt.shiftKey || this.store.getDesignFidelity() === 'exact-pixel';
let nextRadius = Math.max(0, Math.round(startRadius + delta));
if (!isExact) {
nextRadius = snapRadiusToScale(nextRadius);
}
if (needsOverflowGuard && !overflowGuarded && nextRadius !== Math.round(startRadius)) {
el.style.overflow = 'hidden';
this.store.recordStyleChange(el, 'overflow', 'hidden', {
actionType: 'style-changed',
tailwindIntent: 'overflow-hidden',
});
overflowGuarded = true;
}
const guardBadge = overflowGuarded ? ' [overflow-hidden]' : '';
if (isAlt) {
const twIntent = getCornerTailwindIntent(cornerCfg.twPrefix, nextRadius);
this.store.recordStyleChange(el, cornerCfg.cssProp, `${nextRadius}px`, {
actionType: 'corner-radius-dragged',
exactValueRequested: isExact,
tailwindIntent: twIntent,
});
this.tooltipPill.textContent = `Raio (${cornerCfg.label}): ${nextRadius}px (${twIntent})${guardBadge}`;
} else {
const twIntent =
TAILWIND_RADIUS_MAP[nextRadius] ||
(nextRadius >= 48 ? 'rounded-full' : `rounded-[${nextRadius}px]`);
this.store.recordStyleChange(el, 'borderRadius', `${nextRadius}px`, {
actionType: 'corner-radius-dragged',
exactValueRequested: isExact,
tailwindIntent: twIntent,
});
this.tooltipPill.textContent = `Raio: ${nextRadius}px (${twIntent})${guardBadge}`;
}
this.syncPositions();
this.onAfterChange();
};
const onUp = () => {
this.isDraggingGizmo = false;
this.tooltipPill.style.display = 'none';
};
listenForDrag(e.pointerId, onMove, onUp);
}
startPaddingDrag(e, side) {
const el = this.selectedElement;
if (!el || this.isDraggingGizmo) return;
e.preventDefault();
e.stopPropagation();
this.isDraggingGizmo = true;
const startX = e.clientX;
const startY = e.clientY;
const initialComputed = window.getComputedStyle(el);
const propMap = {
top: 'paddingTop',
right: 'paddingRight',
bottom: 'paddingBottom',
left: 'paddingLeft',
};
const startVal = parseFloat((initialComputed)[propMap[side]] || '0') || 0;
const startPads = {};
for (const s of ['top', 'right', 'bottom', 'left']) {
startPads[s] = parseFloat((initialComputed)[propMap[s]] || '0') || 0;
}
const touched = new Set();
const SIDE_PREFIX = { top: 'pt', right: 'pr', bottom: 'pb', left: 'pl' };
this.paddingShadeEl.style.display = 'block';
this.tooltipPill.style.display = 'block';
const onMove = (moveEvt) => {
let delta = 0;
if (side === 'top') delta = moveEvt.clientY - startY;
else if (side === 'bottom') delta = startY - moveEvt.clientY;
else if (side === 'left') delta = moveEvt.clientX - startX;
else if (side === 'right') delta = startX - moveEvt.clientX;
const isAlt = moveEvt.altKey;
const isShift = moveEvt.shiftKey;
const isUniform = isAlt && isShift;
const isSymmetric = isAlt && !isShift;
const isExact = this.store.getDesignFidelity() === 'exact-pixel' || (isShift && !isAlt);
const rect = el.getBoundingClientRect();
const currentComputed = window.getComputedStyle(el);
const borderTop = parseFloat(currentComputed.borderTopWidth || '0') || 0;
const borderBottom = parseFloat(currentComputed.borderBottomWidth || '0') || 0;
const borderLeft = parseFloat(currentComputed.borderLeftWidth || '0') || 0;
const borderRight = parseFloat(currentComputed.borderRightWidth || '0') || 0;
const curPT = parseFloat(currentComputed.paddingTop || '0') || 0;
const curPB = parseFloat(currentComputed.paddingBottom || '0') || 0;
const curPL = parseFloat(currentComputed.paddingLeft || '0') || 0;
const curPR = parseFloat(currentComputed.paddingRight || '0') || 0;
let minChildW = 0;
let minChildH = 0;
if (el.children && el.children.length > 0) {
for (let i = 0; i < el.children.length; i++) {
const ch = el.children[i];
if (ch && typeof ch.getBoundingClientRect === 'function') {
const cRect = ch.getBoundingClientRect();
if (cRect.width > minChildW) minChildW = cRect.width;
if (cRect.height > minChildH) minChildH = cRect.height;
}
}
}
const MIN_CONTENT_SIZE = 16;
const safeContentW = Math.max(minChildW, MIN_CONTENT_SIZE);
const safeContentH = Math.max(minChildH, MIN_CONTENT_SIZE);
const maxAvailH = Math.max(0, rect.width - borderLeft - borderRight - safeContentW);
const maxAvailV = Math.max(0, rect.height - borderTop - borderBottom - safeContentH);
let maxPad = Infinity;
if (isUniform) {
const maxPadV = Math.floor(maxAvailV / 2);
const maxPadH = Math.floor(maxAvailH / 2);
maxPad = Math.max(0, Math.min(maxPadV, maxPadH));
} else if (isSymmetric) {
if (side === 'top' || side === 'bottom') {
maxPad = Math.max(0, Math.floor(maxAvailV / 2));
} else {
maxPad = Math.max(0, Math.floor(maxAvailH / 2));
}
} else {
if (side === 'top') {
maxPad = Math.max(0, maxAvailV - curPB);
} else if (side === 'bottom') {
maxPad = Math.max(0, maxAvailV - curPT);
} else if (side === 'left') {
maxPad = Math.max(0, maxAvailH - curPR);
} else if (side === 'right') {
maxPad = Math.max(0, maxAvailH - curPL);
}
}
const rawPad = Math.max(0, Math.round(startVal + delta));
const isGuarded = rawPad > maxPad;
let nextPad = Math.min(rawPad, maxPad);
if (!isExact) {
nextPad = Math.round(nextPad / 4) * 4;
if (nextPad > maxPad) {
nextPad = Math.floor(maxPad / 4) * 4;
}
nextPad = Math.max(0, nextPad);
}
const scaleUnit = nextPad / 4;
const prefix = isUniform
? 'p'
: isSymmetric
? side === 'top' || side === 'bottom'
? 'py'
: 'px'
: { top: 'pt', right: 'pr', bottom: 'pb', left: 'pl' }[side];
const twIntent = Number.isInteger(scaleUnit)
? `${prefix}-${scaleUnit}`
: `${prefix}-[${nextPad}px]`;
const opposite = {
top: 'bottom',
bottom: 'top',
left: 'right',
right: 'left',
};
const scope = isUniform
? ['top', 'right', 'bottom', 'left']
: isSymmetric
? [side, opposite[side]]
: [side];
if (isUniform) {
for (const s of scope) {
this.store.recordStyleChange(el, propMap[s], `${nextPad}px`, {
actionType: 'padding-dragged',
exactValueRequested: isExact,
tailwindIntent: twIntent,
});
}
} else {
this.store.recordStyleChange(el, propMap[side], `${nextPad}px`, {
actionType: 'padding-dragged',
exactValueRequested: isExact,
tailwindIntent: twIntent,
});
if (moveEvt.altKey) {
this.store.recordStyleChange(el, propMap[opposite[side]], `${nextPad}px`, {
actionType: 'padding-dragged',
exactValueRequested: isExact,
tailwindIntent: twIntent,
});
}
}
for (const s of [...touched]) {
if (scope.includes(s)) continue;
const startPx = startPads[s];
this.store.recordStyleChange(el, propMap[s], `${startPx}px`, {
actionType: 'padding-dragged',
exactValueRequested: isExact,
tailwindIntent: Number.isInteger(startPx / 4)
? `${SIDE_PREFIX[s]}-${startPx / 4}`
: `${SIDE_PREFIX[s]}-[${startPx}px]`,
});
touched.delete(s);
}
for (const s of scope) touched.add(s);
const updatedComputed = window.getComputedStyle(el);
this.paddingShadeEl.style.borderTopWidth = updatedComputed.paddingTop;
this.paddingShadeEl.style.borderRightWidth = updatedComputed.paddingRight;
this.paddingShadeEl.style.borderBottomWidth = updatedComputed.paddingBottom;
this.paddingShadeEl.style.borderLeftWidth = updatedComputed.paddingLeft;
const sideLabel = isUniform
? '4 lados'
: isSymmetric
? (side === 'top' || side === 'bottom' ? 'vertical' : 'horizontal')
: PADDING_SIDE_LABELS[side];
const guardBadge = isGuarded ? ' [guarda contra colapso]' : '';
this.tooltipPill.textContent = `Padding (${sideLabel}): ${nextPad}px (${twIntent})${guardBadge}`;
this.tooltipPill.classList.toggle('ajeito-gizmo-pill--guarded', isGuarded);
this.syncPositions();
this.onAfterChange();
};
const onUp = () => {
this.isDraggingGizmo = false;
this.paddingShadeEl.style.display = 'none';
this.tooltipPill.style.display = 'none';
this.tooltipPill.classList.remove('ajeito-gizmo-pill--guarded');
};
listenForDrag(e.pointerId, onMove, onUp);
}
}
class DragEngine {
static animateFlip = SessionStore.animateFlip;
overlayLayer;
store;
onUpdateUI;
onToast;
dropIndicatorEl;
dropBadgeEl;
distanceGuideTop;
distanceGuideBottom;
distanceGuideLeft;
distanceGuideRight;
distanceLabelTop;
distanceLabelBottom;
distanceLabelLeft;
distanceLabelRight;
siblingHighlightEl;
distanceGuideH;
distanceGuideV;
distanceLabelH;
distanceLabelV;
selectedElement = null;
enabled = false;
isDragging = false;
dragCleanup = null;
draggedEl = null;
opacityBackup = null;
isInlineEditingProbe = null;
editsGridPlacement;
nudgeSession = null;
boundMouseDown;
boundKeyDown;
boundKeyUp;
constructor(overlayLayer, store, onUpdateUI, onToast) {
this.overlayLayer = overlayLayer;
this.store = store;
this.onUpdateUI = onUpdateUI;
this.onToast = onToast;
this.dropIndicatorEl = document.createElement('div');
this.dropIndicatorEl.className = 'ajeito-drop-line';
this.dropBadgeEl = document.createElement('span');
this.dropBadgeEl.className = 'ajeito-drop-badge';
this.dropIndicatorEl.appendChild(this.dropBadgeEl);
this.overlayLayer.appendChild(this.dropIndicatorEl);
this.siblingHighlightEl = document.createElement('div');
this.siblingHighlightEl.className = 'ajeito-distance-sibling-box';
this.overlayLayer.appendChild(this.siblingHighlightEl);
this.distanceGuideTop = document.createElement('div');
this.distanceGuideTop.className = 'ajeito-distance-guide ajeito-distance-guide--v ajeito-distance-guide--top';
this.distanceLabelTop = document.createElement('span');
this.distanceLabelTop.className = 'ajeito-distance-label';
this.distanceGuideTop.appendChild(this.distanceLabelTop);
this.overlayLayer.appendChild(this.distanceGuideTop);
this.distanceGuideBottom = document.createElement('div');
this.distanceGuideBottom.className = 'ajeito-distance-guide ajeito-distance-guide--v ajeito-distance-guide--bottom';
this.distanceLabelBottom = document.createElement('span');
this.distanceLabelBottom.className = 'ajeito-distance-label';
this.distanceGuideBottom.appendChild(this.distanceLabelBottom);
this.overlayLayer.appendChild(this.distanceGuideBottom);
this.distanceGuideLeft = document.createElement('div');
this.distanceGuideLeft.className = 'ajeito-distance-guide ajeito-distance-guide--h ajeito-distance-guide--left';
this.distanceLabelLeft = document.createElement('span');
this.distanceLabelLeft.className = 'ajeito-distance-label';
this.distanceGuideLeft.appendChild(this.distanceLabelLeft);
this.overlayLayer.appendChild(this.distanceGuideLeft);
this.distanceGuideRight = document.createElement('div');
this.distanceGuideRight.className = 'ajeito-distance-guide ajeito-distance-guide--h ajeito-distance-guide--right';
this.distanceLabelRight = document.createElement('span');
this.distanceLabelRight.className = 'ajeito-distance-label';
this.distanceGuideRight.appendChild(this.distanceLabelRight);
this.overlayLayer.appendChild(this.distanceGuideRight);
this.distanceGuideH = this.distanceGuideLeft;
this.distanceGuideV = this.distanceGuideTop;
this.distanceLabelH = this.distanceLabelLeft;
this.distanceLabelV = this.distanceLabelTop;
this.boundMouseDown = this.handleMouseDown.bind(this);
this.boundKeyDown = this.handleKeyDown.bind(this);
this.boundKeyUp = this.handleKeyUp.bind(this);
}
enable() {
if (this.enabled) return;
this.enabled = true;
if (typeof PointerEvent === 'undefined') {
window.addEventListener('mousedown', this.boundMouseDown, true);
}
window.addEventListener('keydown', this.boundKeyDown, true);
window.addEventListener('keyup', this.boundKeyUp, true);
}
disable() {
if (!this.enabled) return;
this.enabled = false;
this.cancelDrag();
window.removeEventListener('mousedown', this.boundMouseDown, true);
window.removeEventListener('keydown', this.boundKeyDown, true);
window.removeEventListener('keyup', this.boundKeyUp, true);
this.hideGuides();
}
setInlineEditingProbe(probe) {
this.isInlineEditingProbe = probe;
}
setSelectedElement(el) {
if (this.draggedEl && el !== this.draggedEl) this.cancelDrag();
this.selectedElement = el;
if (!el) this.hideGuides();
}
showDistanceGuidesForElement(el) {
const parent = el.parentElement;
if (parent && parent !== document.body) {
this.renderFigmaDistanceGuides(el, parent);
}
}
hideGuides() {
this.dropIndicatorEl.style.display = 'none';
this.distanceGuideTop.style.display = 'none';
this.distanceGuideBottom.style.display = 'none';
this.distanceGuideLeft.style.display = 'none';
this.distanceGuideRight.style.display = 'none';
if (this.siblingHighlightEl) this.siblingHighlightEl.style.display = 'none';
}
handleKeyDown(e) {
if (e.key === 'Escape' && this.dragCleanup) {
this.cancelDrag();
return;
}
if (!this.enabled || !this.selectedElement || e.repeat) return;
if (e.key === 'Alt') {
const parent = this.selectedElement.parentElement;
if (parent && parent !== document.body) {
this.renderFigmaDistanceGuides(this.selectedElement, parent);
}
}
}
handleKeyUp(e) {
if (!this.enabled) return;
if (e.key === 'Alt' && !this.isDragging) {
this.hideGuides();
}
}
handleMouseDown(e) {
if (!this.enabled || e.button !== 0) return;
if (EventShield.isEventInsideAjeitoUI(e)) return;
this.startDrag(e.clientX, e.clientY, { shiftKey: e.shiftKey, altKey: e.altKey });
if (this.dragCleanup) e.preventDefault();
}
startDrag(startX, startY, mods = {}) {
const el = this.selectedElement;
if (!this.enabled || !el) return;
if (el === document.body || el === document.documentElement) return;
const parent = el.parentElement;
const editable = Boolean(
el.isContentEditable ||
(typeof el.closest === 'function' && el.closest('[contenteditable="true"]')) ||
(this.isInlineEditingProbe && this.isInlineEditingProbe())
);
if (
!parent ||
!shouldStartDrag({
button: 0,
hasSelected: true,
insideUI: false,
editable,
shift: Boolean(mods.shiftKey),
multi: false,
hasParent: parent !== document.body,
})
) {
return;
}
this.cancelDrag();
const computed = window.getComputedStyle(el);
const startMarginTop = parseFloat(computed.marginTop || '0') || 0;
const startMarginLeft = parseFloat(computed.marginLeft || '0') || 0;
const siblings = Array.from(parent.children).filter(
(c) => c instanceof HTMLElement && c.id !== 'ajeito-root'
);
const initialIndex = siblings.indexOf(el);
let candidateTargetIndex = initialIndex;
const gridItem = this.editsGridPlacement?.(parent) && isGrid(getComputedStyle(parent).display)
&& !['absolute', 'fixed'].includes(computed.position);
let gridCandidate = null;
let hasMovedThreshold = false;
const listCtx = SelectionEngine.detectListContext(el);
const fiber = findReactFiberOnElement(el);
const isMapList = listCtx.isLikelyListItem || (fiber && fiber.key != null);
const onMove = (moveEvt) => {
const dx = moveEvt.clientX - startX;
const dy = moveEvt.clientY - startY;
if (!hasMovedThreshold && Math.hypot(dx, dy) < 6) {
return;
}
hasMovedThreshold = true;
this.isDragging = true;
gridCandidate = null;
if (gridItem && !moveEvt.altKey) {
this.hideGuides();
this.restoreDragOpacity();
candidateTargetIndex = initialIndex;
gridCandidate = gridDrop(el, startX, startY, moveEvt.clientX, moveEvt.clientY);
const indicator = this.dropIndicatorEl;
indicator.classList.toggle('ajeito-drop-line--cell', Boolean(gridCandidate));
this.dropBadgeEl.style.display = 'none';
if (gridCandidate) {
const { col, row } = gridCandidate;
Object.assign(indicator.style, {
display: 'block', left: `${col.start}px`, top: `${row.start}px`,
width: `${col.end - col.start}px`, height: `${row.end - row.start}px`,
});
} else indicator.style.display = 'none';
return;
}
this.dropIndicatorEl.classList.remove('ajeito-drop-line--cell');
if (moveEvt.altKey || siblings.length < 2) {
this.dropIndicatorEl.style.display = 'none';
candidateTargetIndex = initialIndex;
this.restoreDragOpacity();
const isExact = moveEvt.shiftKey || this.store.getDesignFidelity() === 'exact-pixel';
const snap = (v) => (isExact ? Math.round(v) : Math.round(v / 4) * 4);
const nextMt = snap(startMarginTop + dy);
const nextMl = snap(startMarginLeft + dx);
this.beginNudgeSession(el, parent);
this.store.recordStyleChange(el, 'marginTop', `${nextMt}px`, {
actionType: 'drag-nudged',
exactValueRequested: isExact,
});
this.store.recordStyleChange(el, 'marginLeft', `${nextMl}px`, {
actionType: 'drag-nudged',
exactValueRequested: isExact,
});
const nudgeResult = this.store.recordNudgeOffset(
el,
nextMl - startMarginLeft,
nextMt - startMarginTop,
isExact
);
if (nudgeResult.layoutTranslation === 'auto-margin') {
if (nudgeResult.autoMarginDirection === 'left') {
el.style.marginLeft = 'auto';
this.store.recordStyleChange(el, 'marginLeft', 'auto', {
actionType: 'drag-nudged',
exactValueRequested: isExact,
});
} else if (nudgeResult.autoMarginDirection === 'right') {
el.style.marginRight = 'auto';
this.store.recordStyleChange(el, 'marginRight', 'auto', {
actionType: 'drag-nudged',
exactValueRequested: isExact,
});
} else if (nudgeResult.autoMarginDirection === 'top') {
el.style.marginTop = 'auto';
this.store.recordStyleChange(el, 'marginTop', 'auto', {
actionType: 'drag-nudged',
exactValueRequested: isExact,
});
} else if (nudgeResult.autoMarginDirection === 'bottom') {
el.style.marginBottom = 'auto';
this.store.recordStyleChange(el, 'marginBottom', 'auto', {
actionType: 'drag-nudged',
exactValueRequested: isExact,
});
}
} else if (nudgeResult.layoutTranslation === 'gap' && nudgeResult.gapValuePx !== undefined) {
const parentComp = window.getComputedStyle(parent);
const isGrid = parentComp.display.includes('grid');
const isRow = isGrid || (parentComp.display.includes('flex') && !parentComp.flexDirection.startsWith('column'));
const prop = isGrid ? 'gap' : (isRow ? 'columnGap' : 'rowGap');
parent.style[prop] = `${nudgeResult.gapValuePx}px`;
this.store.recordStyleChange(parent, prop, `${nudgeResult.gapValuePx}px`, {
actionType: 'drag-nudged',
exactValueRequested: isExact,
});
}
this.renderFigmaDistanceGuides(el, parent);
this.onUpdateUI();
return;
}
this.hideGuides();
this.applyDragOpacity(el);
const parentComputed = window.getComputedStyle(parent);
const isColumn =
parentComputed.display.includes('flex') && parentComputed.flexDirection.startsWith('column');
const isRow =
parentComputed.display.includes('grid') ||
(parentComputed.display.includes('flex') && !parentComputed.flexDirection.startsWith('column'));
let indicatorRect = null;
let placeAfter = false;
if (isColumn) {
let closestIdx = initialIndex;
let minDistance = Infinity;
siblings.forEach((sib, idx) => {
const r = sib.getBoundingClientRect();
const centerX = r.left + r.width / 2;
const centerY = r.top + r.height / 2;
const dist = Math.hypot(moveEvt.clientX - centerX, moveEvt.clientY - centerY);
if (dist < minDistance) {
minDistance = dist;
closestIdx = idx;
indicatorRect = r;
placeAfter = moveEvt.clientY > centerY;
}
});
const reversedDom = parentComputed.flexDirection === 'column-reverse';
const domAfter = reversedDom ? !placeAfter : placeAfter;
const targetSlot = domAfter ? closestIdx + 1 : closestIdx;
candidateTargetIndex = targetSlot > initialIndex ? targetSlot - 1 : targetSlot;
candidateTargetIndex = Math.max(0, Math.min(siblings.length - 1, candidateTargetIndex));
if (indicatorRect) {
const r = indicatorRect;
this.dropIndicatorEl.style.display = 'block';
this.dropIndicatorEl.style.height = '3px';
this.dropIndicatorEl.style.width = `${r.width}px`;
this.dropIndicatorEl.style.left = `${r.left}px`;
this.dropIndicatorEl.style.top = `${placeAfter ? r.bottom + 2 : r.top - 4}px`;
}
} else {
const rows = [];
siblings.forEach((sib, idx) => {
const r = sib.getBoundingClientRect();
const existingRow = rows.find(
(row) => Math.abs(r.top - row.top) < Math.max(12, r.height * 0.45)
);
if (existingRow) {
existingRow.items.push({ element: sib, index: idx, rect: r });
existingRow.bottom = Math.max(existingRow.bottom, r.bottom);
existingRow.top = Math.min(existingRow.top, r.top);
} else {
rows.push({
top: r.top,
bottom: r.bottom,
items: [{ element: sib, index: idx, rect: r }],
});
}
});
rows.sort((a, b) => a.top - b.top);
for (const row of rows) {
row.items.sort((a, b) => a.rect.left - b.rect.left);
}
let targetRow = rows[0] || { top: 0, bottom: 0, items: [] };
if (rows.length > 1) {
if (moveEvt.clientY <= rows[0].top) {
targetRow = rows[0];
} else if (moveEvt.clientY >= rows[rows.length - 1].bottom) {
targetRow = rows[rows.length - 1];
} else {
let minRowDist = Infinity;
for (const row of rows) {
const rowCenterY = (row.top + row.bottom) / 2;
const distY = Math.abs(moveEvt.clientY - rowCenterY);
if (moveEvt.clientY >= row.top && moveEvt.clientY <= row.bottom) {
targetRow = row;
break;
}
if (distY < minRowDist) {
minRowDist = distY;
targetRow = row;
}
}
}
}
const rowItems = targetRow.items;
let targetSlot = initialIndex;
if (rowItems.length > 0) {
let closestItem = rowItems[0];
let minItemDist = Infinity;
for (const it of rowItems) {
const centerX = it.rect.left + it.rect.width / 2;
const centerY = it.rect.top + it.rect.height / 2;
const dist = Math.hypot(moveEvt.clientX - centerX, moveEvt.clientY - centerY);
if (dist < minItemDist) {
minItemDist = dist;
closestItem = it;
}
}
const centerX = closestItem.rect.left + closestItem.rect.width / 2;
placeAfter = moveEvt.clientX > centerX;
const reversedDom =
(parentComputed.flexDirection === 'row-reverse') !== (parentComputed.direction === 'rtl');
const domAfter = reversedDom ? !placeAfter : placeAfter;
targetSlot = domAfter ? closestItem.index + 1 : closestItem.index;
indicatorRect = closestItem.rect;
}
candidateTargetIndex = targetSlot > initialIndex ? targetSlot - 1 : targetSlot;
candidateTargetIndex = Math.max(0, Math.min(siblings.length - 1, candidateTargetIndex));
if (indicatorRect) {
const r = indicatorRect;
this.dropIndicatorEl.style.display = 'block';
this.dropIndicatorEl.style.width = '3px';
this.dropIndicatorEl.style.height = `${r.height}px`;
this.dropIndicatorEl.style.top = `${r.top}px`;
this.dropIndicatorEl.style.left = `${placeAfter ? r.right + 2 : r.left - 4}px`;
}
}
if (isMapList) {
this.dropIndicatorEl.classList.add('ajeito-drop-line--map');
this.dropBadgeEl.textContent = `.map() #${candidateTargetIndex + 1}`;
this.dropBadgeEl.className = 'ajeito-drop-badge ajeito-drop-badge--map';
this.dropBadgeEl.style.display = 'block';
} else {
this.dropIndicatorEl.classList.remove('ajeito-drop-line--map');
this.dropBadgeEl.textContent = `#${candidateTargetIndex + 1}`;
this.dropBadgeEl.className = 'ajeito-drop-badge';
this.dropBadgeEl.style.display = 'block';
}
};
const onEnd = (event) => {
if (!event) {
this.cancelDrag();
return;
}
const wasDragging = this.isDragging;
this.finishDrag();
if (wasDragging && gridCandidate && el.parentElement === parent && !event.altKey) {
const { col, row } = gridCandidate;
const options = { stateTarget: 'default', exactValueRequested: true };
this.store.batchLayoutEdit(() => {
this.store.recordStyleChange(el, 'gridColumn', col.value, options);
this.store.recordStyleChange(el, 'gridRow', row.value, options);
});
this.onUpdateUI();
return;
}
if (wasDragging && candidateTargetIndex !== initialIndex && candidateTargetIndex >= 0) {
this.store.recordReorderInParent(el, parent, initialIndex, candidateTargetIndex);
if (this.onToast) {
const msg = isMapList
? `Reordenado no .map() · #${initialIndex + 1} → #${candidateTargetIndex + 1}`
: `Reordenado · #${initialIndex + 1} → #${candidateTargetIndex + 1}`;
this.onToast(msg, 'success');
}
this.onUpdateUI();
}
};
const blockNativeSelection = (ev) => ev.preventDefault();
const stopTracking = listenForDrag(mods.pointerId, onMove, onEnd);
window.addEventListener('selectstart', blockNativeSelection, true);
window.addEventListener('dragstart', blockNativeSelection, true);
this.draggedEl = el;
this.dragCleanup = () => {
stopTracking();
window.removeEventListener('selectstart', blockNativeSelection, true);
window.removeEventListener('dragstart', blockNativeSelection, true);
};
}
applyDragOpacity(el) {
if (!this.opacityBackup) {
const priority =
typeof el.style.getPropertyPriority === 'function' ? el.style.getPropertyPriority('opacity') : '';
this.opacityBackup = { el, value: el.style.opacity || '', priority };
}
el.style.opacity = '0.55';
}
restoreDragOpacity() {
const b = this.opacityBackup;
this.opacityBackup = null;
if (!b) return;
if (b.priority && typeof b.el.style.setProperty === 'function') {
b.el.style.setProperty('opacity', b.value, b.priority);
} else {
b.el.style.opacity = b.value;
}
}
cancelDrag() {
this.rollbackNudgeSession();
this.teardownDrag();
}
finishDrag() {
this.nudgeSession = null;
this.teardownDrag();
}
teardownDrag() {
const cleanup = this.dragCleanup;
this.dragCleanup = null;
this.draggedEl = null;
if (cleanup) cleanup();
this.restoreDragOpacity();
if (cleanup || this.isDragging) this.hideGuides();
this.isDragging = false;
}
static NUDGE_ELEMENT_PROPS = ['marginTop', 'marginLeft', 'marginRight', 'marginBottom', 'display'];
static NUDGE_PARENT_PROPS = ['gap', 'columnGap', 'rowGap'];
static toKebab(prop) {
return prop.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);
}
beginNudgeSession(el, parent) {
if (this.nudgeSession) return;
const inline = [];
const snapshot = (target, props) => {
for (const prop of props) {
const style = target.style;
const priority =
typeof style.getPropertyPriority === 'function' ? style.getPropertyPriority(DragEngine.toKebab(prop)) : '';
inline.push({ target, prop, value: (style)[prop] || '', priority: priority || '' });
}
};
snapshot(el, DragEngine.NUDGE_ELEMENT_PROPS);
snapshot(parent, DragEngine.NUDGE_PARENT_PROPS);
this.nudgeSession = {
undoDepth: typeof this.store.getUndoCount === 'function' ? this.store.getUndoCount() : -1,
inline,
};
}
rollbackNudgeSession() {
const session = this.nudgeSession;
this.nudgeSession = null;
if (!session) return;
if (session.undoDepth >= 0 && typeof this.store.rollbackToUndoDepth === 'function') {
this.store.rollbackToUndoDepth(session.undoDepth);
}
for (const { target, prop, value, priority } of session.inline) {
const style = target.style;
if (priority && typeof style.setProperty === 'function') {
style.setProperty(DragEngine.toKebab(prop), value, priority);
} else {
(style)[prop] = value;
}
}
this.onUpdateUI();
}
calculateDistanceGuides(el, parent) {
const elRect = el.getBoundingClientRect();
const parentRect = parent.getBoundingClientRect();
let distTop = Math.max(0, Math.round(elRect.top - parentRect.top));
let distLeft = Math.max(0, Math.round(elRect.left - parentRect.left));
let distBottom = Math.max(0, Math.round(parentRect.bottom - elRect.bottom));
let distRight = Math.max(0, Math.round(parentRect.right - elRect.right));
let topTarget = 'parent';
let bottomTarget = 'parent';
let leftTarget = 'parent';
let rightTarget = 'parent';
let topSibling;
let bottomSibling;
let leftSibling;
let rightSibling;
const siblings = Array.from(parent.children).filter(
(c) =>
c instanceof HTMLElement && c !== el && c.id !== 'ajeito-root' && c.offsetParent !== null
);
let minTopDist = Infinity;
for (const sib of siblings) {
const sibRect = sib.getBoundingClientRect();
if (sibRect.bottom <= elRect.top + 2) {
const overlapX = Math.min(elRect.right, sibRect.right) - Math.max(elRect.left, sibRect.left);
const d = Math.max(0, Math.round(elRect.top - sibRect.bottom));
if (overlapX > 0 && d < minTopDist) {
minTopDist = d;
distTop = d;
topTarget = 'sibling';
topSibling = sib;
}
}
}
let minBottomDist = Infinity;
for (const sib of siblings) {
const sibRect = sib.getBoundingClientRect();
if (sibRect.top >= elRect.bottom - 2) {
const overlapX = Math.min(elRect.right, sibRect.right) - Math.max(elRect.left, sibRect.left);
const d = Math.max(0, Math.round(sibRect.top - elRect.bottom));
if (overlapX > 0 && d < minBottomDist) {
minBottomDist = d;
distBottom = d;
bottomTarget = 'sibling';
bottomSibling = sib;
}
}
}
let minLeftDist = Infinity;
for (const sib of siblings) {
const sibRect = sib.getBoundingClientRect();
if (sibRect.right <= elRect.left + 2) {
const overlapY = Math.min(elRect.bottom, sibRect.bottom) - Math.max(elRect.top, sibRect.top);
const d = Math.max(0, Math.round(elRect.left - sibRect.right));
if (overlapY > 0 && d < minLeftDist) {
minLeftDist = d;
distLeft = d;
leftTarget = 'sibling';
leftSibling = sib;
}
}
}
let minRightDist = Infinity;
for (const sib of siblings) {
const sibRect = sib.getBoundingClientRect();
if (sibRect.left >= elRect.right - 2) {
const overlapY = Math.min(elRect.bottom, sibRect.bottom) - Math.max(elRect.top, sibRect.top);
const d = Math.max(0, Math.round(sibRect.left - elRect.right));
if (overlapY > 0 && d < minRightDist) {
minRightDist = d;
distRight = d;
rightTarget = 'sibling';
rightSibling = sib;
}
}
}
return {
distTop,
distBottom,
distLeft,
distRight,
topTarget,
bottomTarget,
leftTarget,
rightTarget,
topSibling,
bottomSibling,
leftSibling,
rightSibling,
};
}
renderFigmaDistanceGuides(el, parent) {
const elRect = el.getBoundingClientRect();
const parentRect = parent.getBoundingClientRect();
const meas = this.calculateDistanceGuides(el, parent);
if (meas.distTop > 0) {
this.distanceGuideTop.style.display = 'block';
const startY =
meas.topTarget === 'sibling' && meas.topSibling
? meas.topSibling.getBoundingClientRect().bottom
: parentRect.top;
this.distanceGuideTop.style.left = `${Math.round(elRect.left + elRect.width / 2)}px`;
this.distanceGuideTop.style.top = `${Math.round(startY)}px`;
this.distanceGuideTop.style.height = `${meas.distTop}px`;
this.distanceLabelTop.textContent = `${meas.distTop}px`;
this.distanceGuideTop.title =
meas.topTarget === 'sibling'
? 'Distância para irmão acima'
: 'Distância para container pai (topo)';
} else {
this.distanceGuideTop.style.display = 'none';
}
if (meas.distBottom > 0) {
this.distanceGuideBottom.style.display = 'block';
this.distanceGuideBottom.style.left = `${Math.round(elRect.left + elRect.width / 2)}px`;
this.distanceGuideBottom.style.top = `${Math.round(elRect.bottom)}px`;
this.distanceGuideBottom.style.height = `${meas.distBottom}px`;
this.distanceLabelBottom.textContent = `${meas.distBottom}px`;
this.distanceGuideBottom.title =
meas.bottomTarget === 'sibling'
? 'Distância para irmão abaixo'
: 'Distância para container pai (base)';
} else {
this.distanceGuideBottom.style.display = 'none';
}
if (meas.distLeft > 0) {
this.distanceGuideLeft.style.display = 'block';
const startX =
meas.leftTarget === 'sibling' && meas.leftSibling
? meas.leftSibling.getBoundingClientRect().right
: parentRect.left;
this.distanceGuideLeft.style.top = `${Math.round(elRect.top + elRect.height / 2)}px`;
this.distanceGuideLeft.style.left = `${Math.round(startX)}px`;
this.distanceGuideLeft.style.width = `${meas.distLeft}px`;
this.distanceLabelLeft.textContent = `${meas.distLeft}px`;
this.distanceGuideLeft.title =
meas.leftTarget === 'sibling'
? 'Distância para irmão à esquerda'
: 'Distância para container pai (esquerda)';
} else {
this.distanceGuideLeft.style.display = 'none';
}
if (meas.distRight > 0) {
this.distanceGuideRight.style.display = 'block';
this.distanceGuideRight.style.top = `${Math.round(elRect.top + elRect.height / 2)}px`;
this.distanceGuideRight.style.left = `${Math.round(elRect.right)}px`;
this.distanceGuideRight.style.width = `${meas.distRight}px`;
this.distanceLabelRight.textContent = `${meas.distRight}px`;
this.distanceGuideRight.title =
meas.rightTarget === 'sibling'
? 'Distância para irmão à direita'
: 'Distância para container pai (direita)';
} else {
this.distanceGuideRight.style.display = 'none';
}
const primarySibling =
meas.leftSibling || meas.rightSibling || meas.topSibling || meas.bottomSibling;
if (primarySibling) {
const sRect = primarySibling.getBoundingClientRect();
this.siblingHighlightEl.style.display = 'block';
this.siblingHighlightEl.style.top = `${Math.round(sRect.top)}px`;
this.siblingHighlightEl.style.left = `${Math.round(sRect.left)}px`;
this.siblingHighlightEl.style.width = `${Math.round(sRect.width)}px`;
this.siblingHighlightEl.style.height = `${Math.round(sRect.height)}px`;
} else {
this.siblingHighlightEl.style.display = 'none';
}
}
}
const LAYER_ROLE_LABELS = {
atom: 'Átomo',
molecule: 'Molécula',
organism: 'Organismo',
page: 'Página',
};
const IGNORED_LAYER_TAGS = new Set([
'SCRIPT',
'STYLE',
'NOSCRIPT',
'META',
'LINK',
'HEAD',
'BR',
'ASTRO-DEV-TOOLBAR',
]);
class LayersDrawer {
uiLayer;
selectionEngine;
store;
callbacks;
drawerEl;
treeContainerEl;
countEl;
footerStatusEl;
searchInput;
emptyStateEl;
isOpen = false;
focusLayer = null;
searchQuery = '';
lastRevealedPrimary = null;
collapsedNodes = new WeakSet();
hiddenElements = new WeakMap();
lockedElements = new WeakSet();
elementToItemMap = new Map();
constructor(uiLayer, selectionEngine, store, callbacks = {}) {
this.uiLayer = uiLayer;
this.selectionEngine = selectionEngine;
this.store = store;
this.callbacks = callbacks;
this.drawerEl = document.createElement('div');
this.drawerEl.className = 'ajeito-layers-drawer';
this.drawerEl.inert = true;
this.drawerEl.setAttribute('data-ajeito-ignore', 'true');
this.drawerEl.setAttribute('role', 'complementary');
this.drawerEl.setAttribute('aria-label', 'Camadas');
this.drawerEl.innerHTML = `
      <div class="ajeito-layers-header">
        <div class="ajeito-layers-title">
          <span>Camadas</span>
          <span class="ajeito-layers-count" id="ajeito-layers-count">0</span>
        </div>
        <div class="ajeito-layers-actions">
          <button type="button" class="ajeito-icon-btn ajeito-layers-icon-btn" id="ajeito-layers-btn-refresh" aria-label="Recarregar camadas" title="Recarregar camadas">
            ${AjeitoIcons.refreshCw(14)}
          </button>
          <button type="button" class="ajeito-icon-btn ajeito-layers-icon-btn" id="ajeito-layers-btn-close" aria-label="Fechar camadas" title="Fechar (Alt+L)">
            ${AjeitoIcons.x(14)}
          </button>
        </div>
      </div>

      <div class="ajeito-layers-search-bar">
        <label class="ajeito-layers-search-field">
          <span class="ajeito-layers-search-icon" aria-hidden="true">${AjeitoIcons.search(12)}</span>
          <input
            type="text"
            class="ajeito-layers-search-input"
            id="ajeito-layers-search"
            placeholder="Buscar camada"
            aria-label="Buscar camada"
            autocomplete="off"
            spellcheck="false"
          />
        </label>
      </div>

      <div class="ajeito-layers-tree" id="ajeito-layers-tree" role="tree" aria-label="Árvore de camadas"></div>
      <div class="ajeito-layers-empty" id="ajeito-layers-empty" hidden>Nenhuma camada encontrada.</div>

      <div class="ajeito-layers-footer">
        <span id="ajeito-layers-footer-status" title="Shift+Clique seleciona várias camadas">Nenhum selecionado</span>
        <button type="button" class="ajeito-btn" id="ajeito-layers-edit" hidden>Editar seleção</button>
      </div>
    `;
this.uiLayer.appendChild(this.drawerEl);
this.treeContainerEl = this.drawerEl.querySelector('#ajeito-layers-tree');
this.treeContainerEl.setAttribute('aria-multiselectable', 'true');
this.countEl = this.drawerEl.querySelector('#ajeito-layers-count');
this.footerStatusEl = this.drawerEl.querySelector('#ajeito-layers-footer-status');
this.searchInput = this.drawerEl.querySelector('#ajeito-layers-search');
this.emptyStateEl = this.drawerEl.querySelector('#ajeito-layers-empty');
this.bindHeaderEvents();
}
isDrawerOpen() {
return this.isOpen;
}
hasFocus() {
return this.drawerEl.contains((this.drawerEl.getRootNode()).activeElement);
}
open() {
if (this.isOpen) return;
this.isOpen = true;
this.drawerEl.inert = false;
this.drawerEl.classList.add('ajeito-layers-drawer--open');
this.refreshTree();
this.callbacks.onStateChange?.(true);
this.searchInput.focus({ preventScroll: true });
}
close() {
if (!this.isOpen) return;
this.isOpen = false;
this.drawerEl.inert = true;
this.drawerEl.classList.remove('ajeito-layers-drawer--open');
this.callbacks.onStateChange?.(false);
}
toggle(force) {
const next = typeof force === 'boolean' ? force : !this.isOpen;
if (next) {
this.open();
} else {
this.close();
}
return this.isOpen;
}
refreshTree() {
const active = (this.drawerEl.getRootNode()).activeElement;
const restoreTreeFocus = this.treeContainerEl.contains(active);
const action = active?.dataset.action;
this.elementToItemMap.clear();
this.treeContainerEl.innerHTML = '';
if (!document.body) return;
let totalCount = 0;
const query = this.searchQuery.trim().toLowerCase();
const buildNode = (el, depth) => {
if (this.shouldIgnoreElement(el)) return null;
totalCount++;
const validChildren = Array.from(el.children).filter(
(c) => c instanceof HTMLElement && !this.shouldIgnoreElement(c)
);
const stack = extractComponentStack(el, 1);
const componentName = stack[0]?.componentName || null;
const atomicRole = stack[0]?.atomicRole || 'atom';
const tagName = el.tagName.toLowerCase();
const idStr = el.id ? `#${el.id}` : '';
const classStr = Array.from(el.classList).slice(0, 2).map((c) => `.${c}`).join('');
const directText = Array.from(el.childNodes).filter((node) => node.nodeType === 3).map((node) => node.nodeValue).join(' ');
const accessibleName = (el.getAttribute('aria-labelledby') || '')
.split(/\s+/).map((id) => document.getElementById(id)?.textContent || '').join(' ').trim()
|| el.getAttribute('aria-label') || el.getAttribute('alt')
|| Array.from((el).labels ?? [], (label) => label.textContent).join(' ');
const matchesSearch =
!query ||
tagName.includes(query) ||
(componentName && componentName.toLowerCase().includes(query)) ||
idStr.toLowerCase().includes(query) ||
classStr.toLowerCase().includes(query) ||
directText.toLowerCase().includes(query) ||
accessibleName.toLowerCase().includes(query);
const itemRow = document.createElement('div');
itemRow.className = 'ajeito-layer-item';
itemRow.style.paddingLeft = `${Math.min(depth * 12 + 4, 136)}px`;
itemRow.setAttribute('role', 'treeitem');
itemRow.setAttribute('aria-label', [componentName || tagName, idStr, (accessibleName || directText).trim().slice(0, 80)].filter(Boolean).join(' '));
itemRow.setAttribute('aria-level', String(depth + 1));
itemRow.tabIndex = -1;
itemRow.dataset.tag = tagName;
const isCollapsed = !query && this.collapsedNodes.has(el);
const isSelected = this.selectionEngine.isElementSelected(el);
const isPrimary = this.selectionEngine.getSelectedElement() === el;
if (isSelected) itemRow.classList.add('ajeito-layer-item--selected');
if (isPrimary) itemRow.classList.add('ajeito-layer-item--primary');
const hasChildren = validChildren.length > 0;
if (hasChildren && !query) itemRow.setAttribute('aria-expanded', String(!isCollapsed));
const caretHtml = hasChildren
? `<span class="ajeito-layer-caret" data-action="toggle-collapse" role="button" aria-label="${isCollapsed ? 'Expandir' : 'Recolher'}" title="${isCollapsed ? 'Expandir' : 'Recolher'}">${
isCollapsed ? AjeitoIcons.chevronRight(10) : AjeitoIcons.chevronDown(10)
}</span>`
: `<span class="ajeito-layer-caret ajeito-layer-caret--empty"></span>`;
let iconSvg = AjeitoIcons.box(12);
if (componentName) {
iconSvg = AjeitoIcons.component(12);
} else if (['div', 'section', 'main', 'header', 'footer', 'nav', 'article', 'aside'].includes(tagName)) {
iconSvg = AjeitoIcons.grid(12);
} else if (['h1', 'h2', 'h3', 'h4', 'p', 'span', 'strong', 'em'].includes(tagName)) {
iconSvg = AjeitoIcons.code(12);
} else if (tagName === 'button' || tagName === 'a' || el.getAttribute('role') === 'button') {
iconSvg = AjeitoIcons.cursorClick(12);
}
const roleBadge = componentName
? `<span class="ajeito-layer-role" title="${LAYER_ROLE_LABELS[atomicRole] || 'Componente'}">${atomicRole[0].toUpperCase()}</span>`
: '';
const isHidden = this.hiddenElements.has(el);
const isLocked = this.lockedElements.has(el);
const eyeIcon = isHidden ? AjeitoIcons.eyeOff(12) : AjeitoIcons.eye(12);
const lockIcon = isLocked ? AjeitoIcons.lock(12) : AjeitoIcons.unlock(12);
const eyeLabel = isHidden ? 'Mostrar na prévia' : 'Ocultar na prévia';
const lockLabel = isLocked ? 'Desbloquear seleção' : 'Bloquear seleção';
if (isHidden) itemRow.classList.add('ajeito-layer-item--hidden');
if (isLocked) itemRow.classList.add('ajeito-layer-item--locked');
itemRow.setAttribute('aria-selected', String(isSelected));
itemRow.innerHTML = `
        ${caretHtml}
        <span class="ajeito-layer-icon">${iconSvg}</span>
        <div class="ajeito-layer-label" title="${escapeHtmlLabel(`${tagName}${idStr}${classStr}`)}">
          <span class="ajeito-layer-name">${escapeHtmlLabel(componentName || tagName)}</span>
          ${roleBadge}
          <span class="ajeito-layer-classes">${escapeHtmlLabel(`${idStr}${classStr}`)}</span>
        </div>
        <div class="ajeito-layer-tools">
          <button type="button" tabindex="-1" class="ajeito-layer-btn ${isHidden ? 'ajeito-layer-btn--active' : ''}" data-action="toggle-visibility" aria-label="${eyeLabel}" title="${eyeLabel}" aria-pressed="${isHidden}">
            ${eyeIcon}
          </button>
          <button type="button" tabindex="-1" class="ajeito-layer-btn ${isLocked ? 'ajeito-layer-btn--active' : ''}" data-action="toggle-lock" aria-label="${lockLabel}" title="${lockLabel}" aria-pressed="${isLocked}">
            ${lockIcon}
          </button>
        </div>
      `;
itemRow.addEventListener('focusin', () => this.setFocusLayer(el));
itemRow.addEventListener('keydown', (event) => this.handleTreeKey(event, el));
itemRow.addEventListener('click', (e) => {
const target = e.target;
const actionBtn = target.closest('[data-action]');
if (actionBtn) {
const action = actionBtn.dataset.action;
if (action === 'toggle-collapse') {
e.stopPropagation();
if (this.collapsedNodes.has(el)) {
this.collapsedNodes.delete(el);
} else {
this.collapsedNodes.add(el);
}
this.refreshTree();
return;
}
if (action === 'toggle-visibility') {
e.stopPropagation();
this.toggleElementVisibility(el);
this.refreshTree();
return;
}
if (action === 'toggle-lock') {
e.stopPropagation();
this.toggleElementLock(el);
this.refreshTree();
return;
}
}
e.stopPropagation();
this.setFocusLayer(el, true);
this.selectLayer(el, e.shiftKey);
});
itemRow.addEventListener('mouseenter', () => {
itemRow.classList.add('ajeito-layer-item--hovered');
this.callbacks.onHoverElement?.(el);
});
itemRow.addEventListener('mouseleave', () => {
itemRow.classList.remove('ajeito-layer-item--hovered');
this.callbacks.onHoverElement?.(null);
});
if (matchesSearch) this.elementToItemMap.set(el, itemRow);
const wrapper = document.createElement('div');
wrapper.className = 'ajeito-layer-node-wrapper';
wrapper.appendChild(itemRow);
let childMatchedAny = false;
if (hasChildren && !isCollapsed) {
const childrenGroup = document.createElement('div');
childrenGroup.className = 'ajeito-layer-children';
childrenGroup.setAttribute('role', 'group');
if (!query) {
childrenGroup.id = `ajeito-layer-group-${totalCount}`;
itemRow.setAttribute('aria-owns', childrenGroup.id);
}
for (const child of validChildren) {
const childRow = buildNode(child, depth + 1);
if (childRow) {
childrenGroup.appendChild(childRow);
childMatchedAny = true;
}
}
wrapper.appendChild(childrenGroup);
}
if (query && !matchesSearch && !childMatchedAny) {
return null;
}
if (query && !matchesSearch) itemRow.remove();
return wrapper;
};
for (const child of Array.from(document.body.children)) {
if (child instanceof HTMLElement && !this.shouldIgnoreElement(child)) {
const nodeEl = buildNode(child, 0);
if (nodeEl) {
this.treeContainerEl.appendChild(nodeEl);
}
}
}
this.countEl.textContent = `${totalCount}`;
this.countEl.title = `${totalCount} ${totalCount === 1 ? 'camada' : 'camadas'}`;
const isEmpty = this.treeContainerEl.childElementCount === 0;
this.emptyStateEl.hidden = !isEmpty;
this.treeContainerEl.hidden = isEmpty;
this.syncSelection(this.selectionEngine.getSelectedElements(), this.selectionEngine.getSelectedElement());
const old = this.focusLayer;
const fallback = this.selectionEngine.getSelectedElement();
const first = this.visibleLayers()[0];
this.focusLayer = null;
const target = old && this.elementToItemMap.has(old) ? old : fallback && this.elementToItemMap.has(fallback) ? fallback : first;
this.setFocusLayer(target);
if (restoreTreeFocus) {
const row = target && this.elementToItemMap.get(target);
(action && row?.querySelector(`button[data-action="${action}"]`) || row || this.searchInput).focus();
}
}
visibleLayers() {
return Array.from(this.elementToItemMap.keys());
}
setFocusLayer(el, focus = false) {
const row = el && this.elementToItemMap.get(el);
if (!el || !row) return;
if (this.focusLayer !== el) {
const previous = this.focusLayer && this.elementToItemMap.get(this.focusLayer);
if (previous) {
previous.tabIndex = -1;
for (const button of previous.querySelectorAll('button')) button.tabIndex = -1;
}
this.focusLayer = el;
row.tabIndex = 0;
for (const button of row.querySelectorAll('button')) button.tabIndex = 0;
}
if (focus) row.focus();
}
selectLayer(el, multiple) {
if (this.lockedElements.has(el)) {
this.callbacks.onToast?.('Camada bloqueada. Desbloqueie para selecionar.', 'warning');
return;
}
this.selectionEngine.selectElementProgrammatically(el, multiple || this.selectionEngine.isMultiSelectMode());
}
handleTreeKey(e, el) {
if (e.target !== this.elementToItemMap.get(el) || e.isComposing) return;
const list = this.visibleLayers();
const i = list.indexOf(el);
let next;
switch (e.key) {
case 'ArrowUp': next = list[i - 1]; break;
case 'ArrowDown': next = list[i + 1]; break;
case 'Home': next = list[0]; break;
case 'End': next = list[list.length - 1]; break;
case 'ArrowRight':
if (this.collapsedNodes.has(el) && !this.searchQuery) {
this.collapsedNodes.delete(el);
this.refreshTree();
} else if (list[i + 1] && el.contains(list[i + 1])) next = list[i + 1];
break;
case 'ArrowLeft':
if (!this.searchQuery && this.elementToItemMap.get(el)?.getAttribute('aria-expanded') === 'true') {
this.collapsedNodes.add(el);
this.refreshTree();
} else {
let parent = el.parentElement;
while (parent && !this.elementToItemMap.has(parent)) parent = parent.parentElement;
next = parent ?? undefined;
}
break;
case 'Enter':
case ' ':
this.selectLayer(el, e.shiftKey);
break;
default: return;
}
e.preventDefault();
if (next) this.setFocusLayer(next, true);
}
syncSelection(selectedElements, primary) {
const edit = this.drawerEl.querySelector('#ajeito-layers-edit');
if (edit) edit.hidden = !primary;
for (const [el, itemRow] of this.elementToItemMap.entries()) {
const isSelected = selectedElements.includes(el);
const isPrimary = el === primary;
itemRow.classList.toggle('ajeito-layer-item--selected', isSelected);
itemRow.classList.toggle('ajeito-layer-item--primary', isPrimary);
itemRow.setAttribute('aria-selected', String(isSelected));
}
if (!primary) this.lastRevealedPrimary = null;
if (primary && this.isOpen) {
if (primary !== this.lastRevealedPrimary) {
this.lastRevealedPrimary = primary;
let curr = primary.parentElement;
let needsRefresh = false;
while (curr && curr !== document.body) {
if (this.collapsedNodes.has(curr)) {
this.collapsedNodes.delete(curr);
needsRefresh = true;
}
curr = curr.parentElement;
}
if (needsRefresh) {
this.refreshTree();
}
}
const activeItem = this.elementToItemMap.get(primary);
if (activeItem) {
activeItem.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
}
}
if (selectedElements.length === 0) {
this.footerStatusEl.textContent = 'Nenhum selecionado';
} else if (selectedElements.length === 1) {
this.footerStatusEl.textContent = '1 selecionado';
} else {
this.footerStatusEl.textContent = `${selectedElements.length} selecionados`;
}
}
toggleElementVisibility(el) {
if (this.hiddenElements.has(el)) {
const prevDisplay = this.hiddenElements.get(el) || '';
el.style.display = prevDisplay;
this.hiddenElements.delete(el);
} else {
this.hiddenElements.set(el, el.style.display);
el.style.display = 'none';
}
}
toggleElementLock(el) {
if (this.lockedElements.has(el)) {
this.lockedElements.delete(el);
el.removeAttribute('data-ajeito-ignore');
} else {
this.lockedElements.add(el);
el.setAttribute('data-ajeito-ignore', 'true');
}
}
shouldIgnoreElement(el) {
if (el.id === 'ajeito-root' || el.hasAttribute('data-ajeito-ignore-internal')) return true;
if (IGNORED_LAYER_TAGS.has(el.tagName)) return true;
if (el.tagName.startsWith('ASTRO-') || el.hasAttribute('data-astro-dev-toolbar')) return true;
return false;
}
bindHeaderEvents() {
this.drawerEl.querySelector('#ajeito-layers-edit')?.addEventListener('click', () => {
this.close();
this.callbacks.onEditSelection?.();
});
this.drawerEl.querySelector('#ajeito-layers-btn-refresh')?.addEventListener('click', () => {
this.refreshTree();
});
this.drawerEl.querySelector('#ajeito-layers-btn-close')?.addEventListener('click', () => {
this.close();
});
this.searchInput.addEventListener('input', () => {
this.searchQuery = this.searchInput.value;
this.refreshTree();
});
this.searchInput.addEventListener('keydown', (e) => {
if (e.key !== 'ArrowDown' || e.isComposing) return;
e.preventDefault();
this.setFocusLayer(this.visibleLayers()[0], true);
});
}
}
class AjeitoSSEClient {
eventSource = null;
serverUrl;
role;
listeners = new Map();
isConnected = false;
reconnectTimer = null;
reconnectAttempts = 0;
clientId = null;
onStatusChange;
pageLifecycleBound = false;
suspendedByPageHide = false;
constructor(options = {}) {
const port = options.serverPort || 4747;
this.serverUrl = options.serverUrl || `http://localhost:${port}`;
this.role = options.role || 'browser';
this.onStatusChange = options.onStatusChange;
}
connect() {
if (typeof window === 'undefined' || typeof window.EventSource === 'undefined') {
return;
}
if (this.eventSource) {
this.disconnect();
}
this.bindPageLifecycle();
try {
const url = `${this.serverUrl}/events?role=${this.role}`;
this.eventSource = new EventSource(url);
this.eventSource.onopen = () => {
this.isConnected = true;
this.reconnectAttempts = 0;
if (this.onStatusChange) {
this.onStatusChange(true, this.clientId);
}
};
this.eventSource.onerror = () => {
const wasConnected = this.isConnected;
this.isConnected = false;
this.clientId = null;
if (wasConnected && this.onStatusChange) {
this.onStatusChange(false, null);
}
if (this.eventSource && this.eventSource.readyState === EventSource.CLOSED) {
this.scheduleReconnect();
}
};
this.registerNativeListener('handshake', (raw) => {
const data = raw;
if (data && data.clientId) {
this.clientId = data.clientId;
if (this.onStatusChange) {
this.onStatusChange(true, this.clientId);
}
}
});
this.registerNativeListener('ping', () => {
});
for (const eventName of this.listeners.keys()) {
this.attachNativeListener(eventName);
}
} catch (err) {
this.scheduleReconnect();
}
}
bindPageLifecycle() {
if (this.pageLifecycleBound || typeof window.addEventListener !== 'function') return;
this.pageLifecycleBound = true;
window.addEventListener('pagehide', () => {
if (!this.eventSource && !this.reconnectTimer) return;
this.disconnect();
this.suspendedByPageHide = true;
});
window.addEventListener('pageshow', (e) => {
if (e && e.persisted && this.suspendedByPageHide) {
this.suspendedByPageHide = false;
this.connect();
}
});
}
registerNativeListener(eventName, handler) {
if (!this.eventSource) return;
this.eventSource.addEventListener(eventName, (e) => {
let data = e.data;
try {
data = JSON.parse(e.data);
} catch {}
handler(data);
});
}
attachNativeListener(eventName) {
if (!this.eventSource) return;
this.eventSource.addEventListener(eventName, (e) => {
let data = e.data;
try {
data = JSON.parse(e.data);
} catch {}
const handlers = this.listeners.get(eventName);
if (handlers) {
for (const fn of handlers) {
try {
fn(data, e);
} catch (err) {
console.error(`[Ajeito SSE Listener Error on '${eventName}']`, err);
}
}
}
});
}
on(eventName, listener) {
if (!this.listeners.has(eventName)) {
this.listeners.set(eventName, new Set());
if (this.eventSource) {
this.attachNativeListener(eventName);
}
}
this.listeners.get(eventName).add(listener);
return () => this.off(eventName, listener);
}
off(eventName, listener) {
const set = this.listeners.get(eventName);
if (set) {
set.delete(listener);
}
}
async emit(eventName, data = {}) {
try {
const res = await fetch(`${this.serverUrl}/events`, {
method: 'POST',
headers: { 'Content-Type': 'application/json' },
body: JSON.stringify({
event: eventName,
data,
clientId: this.clientId,
senderRole: this.role,
timestamp: Date.now(),
}),
});
return res.ok;
} catch (err) {
console.warn('[Ajeito SSE Upstream Error]:', err);
return false;
}
}
getServerUrl() {
return this.serverUrl;
}
getConnected() {
return this.isConnected;
}
getClientId() {
return this.clientId;
}
scheduleReconnect() {
if (this.reconnectTimer) return;
const delay = Math.min(1000 * Math.pow(1.5, this.reconnectAttempts), 8000);
this.reconnectAttempts++;
this.reconnectTimer = setTimeout(() => {
this.reconnectTimer = null;
this.connect();
}, delay);
}
disconnect() {
this.suspendedByPageHide = false;
if (this.reconnectTimer) {
clearTimeout(this.reconnectTimer);
this.reconnectTimer = null;
}
if (this.eventSource) {
this.eventSource.close();
this.eventSource = null;
}
const wasConnected = this.isConnected;
this.isConnected = false;
this.clientId = null;
if (wasConnected && this.onStatusChange) {
this.onStatusChange(false, null);
}
}
}
const THEME_COLOR_PREFIX = '--color-';
const THEME_MAX_COLORS = 3000;
const THEME_MAX_RULE_DEPTH = 8;
function readTailwindV4ThemeColors(doc, win) {
const raw = {};
if (!doc || !doc.documentElement) return {};
const isRootSelector = (selectorText) =>
selectorText.split(',').some((part) => /^(?::root|:host|html)$/.test(part.trim()));
const visit = (rules, depth) => {
if (!rules || depth > THEME_MAX_RULE_DEPTH) return;
for (let i = 0; i < rules.length; i++) {
const rule = rules[i];
if (!rule) continue;
if (rule.style && typeof rule.selectorText === 'string') {
if (isRootSelector(rule.selectorText)) {
for (let k = 0; k < rule.style.length; k++) {
const prop = rule.style[k];
if (typeof prop === 'string' && prop.startsWith(THEME_COLOR_PREFIX)) {
raw[prop] = String(rule.style.getPropertyValue(prop) || '').trim();
}
}
}
if (rule.cssRules) visit(rule.cssRules, depth + 1);
} else if (rule.cssRules) {
visit(rule.cssRules, depth + 1);
}
}
};
const sheets = doc.styleSheets;
for (let i = 0; sheets && i < sheets.length; i++) {
let rules = null;
try {
rules = sheets[i].cssRules;
} catch {
continue;
}
visit(rules, 0);
}
let computed = null;
try {
computed = win && typeof win.getComputedStyle === 'function' ? win.getComputedStyle(doc.documentElement) : null;
} catch {}
if (computed && typeof computed.length === 'number') {
for (let i = 0; i < computed.length; i++) {
const prop = computed[i];
if (typeof prop === 'string' && prop.startsWith(THEME_COLOR_PREFIX) && !(prop in raw)) raw[prop] = '';
}
}
const out = {};
let count = 0;
for (const prop of Object.keys(raw)) {
if (++count > THEME_MAX_COLORS) break;
let value = '';
try {
value = computed ? String(computed.getPropertyValue(prop) || '').trim() : '';
} catch {}
value = value || raw[prop];
const name = prop.slice(THEME_COLOR_PREFIX.length);
if (name && value) out[name] = value;
}
return out;
}
function loadTailwindV4ThemeColors(doc, win) {
try {
return setCustomTailwindColors('css', readTailwindV4ThemeColors(doc, win));
} catch {
return false;
}
}
async function loadServerTailwindTheme(serverUrl, fetchImpl, timeoutMs = 3000) {
const doFetch = fetchImpl || (typeof fetch === 'function' ? fetch : null);
if (!doFetch || !serverUrl) return false;
let timer = null;
try {
const controller = typeof AbortController === 'function' ? new AbortController() : null;
if (controller) timer = setTimeout(() => controller.abort(), timeoutMs);
const res = await doFetch(`${serverUrl}/tailwind-theme`, controller ? { signal: controller.signal } : undefined);
if (!res || !res.ok) return false;
const data = await res.json();
if (!data || typeof data.colors !== 'object' || data.colors === null) return false;
return setCustomTailwindColors('config', data.colors);
} catch {
return false;
} finally {
if (timer) clearTimeout(timer);
}
}
const AJEITO_ALLOW_HOST_ATTR = 'data-ajeito-allow-host';
const DEV_HOSTNAMES = new Set(['localhost', '127.0.0.1', '::1', '0.0.0.0']);
function isPrivateIPv4(host) {
const m = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(host);
if (!m) return false;
const [a, b, c, d] = m.slice(1).map(Number);
if ([a, b, c, d].some((n) => n > 255)) return false;
if (a === 127) return true;
if (a === 10) return true;
if (a === 192 && b === 168) return true;
if (a === 172 && b >= 16 && b <= 31) return true;
if (a === 169 && b === 254) return true;
return false;
}
function isPrivateIPv6(host) {
if (!host.includes(':')) return false;
const h = host.toLowerCase();
if (h === '::1' || /^0*:0*:0*:0*:0*:0*:0*:0*1$/.test(h)) return true;
if (/^f[cd][0-9a-f]{2}:/.test(h)) return true;
if (/^fe[89ab][0-9a-f]:/.test(h)) return true;
return false;
}
function normalizeHostname(hostname) {
let h = String(hostname || '').trim().toLowerCase();
if (h.startsWith('[') && h.endsWith(']')) h = h.slice(1, -1);
if (h.endsWith('.')) h = h.slice(0, -1);
return h;
}
function evaluateRuntimeGuard(input) {
if (input.allowHostAttr) return { allowed: true, reason: 'allow-host-attr' };
if (input.protocol === 'file:') return { allowed: true, reason: 'file-protocol' };
const host = normalizeHostname(input.hostname);
if (host === '') return { allowed: true, reason: 'file-protocol' };
if (DEV_HOSTNAMES.has(host)) return { allowed: true, reason: 'dev-host' };
if (host.endsWith('.localhost')) return { allowed: true, reason: 'dev-host' };
if (isPrivateIPv4(host) || isPrivateIPv6(host)) return { allowed: true, reason: 'private-network' };
if (host.endsWith('.local')) return { allowed: true, reason: 'private-network' };
return { allowed: false, reason: 'blocked-host' };
}
function buildRuntimeGuardWarning(hostname) {
return (
`[Ajeito] Canvas NÃO montado em "${normalizeHostname(hostname)}": não é um host de desenvolvimento. ` +
'A tag <script data-ajeito> ficou no código do projeto. Remova-a com `npx ajeito clean` (ou ' +
'`node scripts/ajeito-cli.mjs clean`) antes do deploy. Para usar o Ajeito num host de dev ' +
`customizado (túnel, domínio interno), adicione o atributo ${AJEITO_ALLOW_HOST_ATTR} na tag.`
);
}
function findAjeitoScriptTag(doc, current) {
if (current && typeof current.hasAttribute === 'function' && current.hasAttribute('data-ajeito')) return current;
try {
return doc?.querySelector?.('script[data-ajeito]') ?? null;
} catch {
return null;
}
}
function resolveAjeitoServerUrl(scriptTag) {
const src = scriptTag?.getAttribute?.('src');
if (src) {
try {
const url = new URL(src);
if (url.protocol === 'http:' || url.protocol === 'https:') return url.origin;
} catch {
}
}
return 'http://localhost:4747';
}
function checkRuntimeEnvironment(win, scriptTag) {
const loc = win?.location;
if (!loc || typeof loc.hostname !== 'string') {
return { allowed: true, reason: 'dev-host', hostname: '' };
}
const allowHostAttr = Boolean(scriptTag && typeof scriptTag.hasAttribute === 'function' && scriptTag.hasAttribute(AJEITO_ALLOW_HOST_ATTR));
const decision = evaluateRuntimeGuard({ hostname: loc.hostname, protocol: loc.protocol, allowHostAttr });
return { ...decision, hostname: loc.hostname };
}
const POINTER_EVENTS = [
'pointerdown',
'pointerup',
'pointermove',
'mousedown',
'mouseup',
'mousemove',
'mouseover',
'click',
'dblclick',
'auxclick',
'contextmenu',
'touchstart',
'touchmove',
'touchend',
'dragstart',
'drop',
'selectstart',
'submit',
];
const KEY_EVENTS = ['keydown', 'keyup', 'keypress'];
const FOCUSABLE_SELECTOR = 'button, [href], input, [tabindex]';
class InteractionLock {
locked = false;
allowRoot = null;
onEscape;
win;
onPointer = (e) => this.handlePointer(e);
onWheel = (e) => this.handleWheel(e);
onKey = (e) => this.handleKey(e);
onFocusIn = (e) => this.handleFocusIn(e);
constructor(win = typeof window !== 'undefined' ? window : null) {
this.win = win;
if (!win || typeof win.addEventListener !== 'function') return;
const opts = { capture: true, passive: false };
for (const name of POINTER_EVENTS) win.addEventListener(name, this.onPointer, opts);
win.addEventListener('wheel', this.onWheel, opts);
for (const name of KEY_EVENTS) win.addEventListener(name, this.onKey, true);
win.addEventListener('focusin', this.onFocusIn, true);
}
lock(allowRoot, onEscape) {
this.locked = true;
this.allowRoot = allowRoot;
this.onEscape = onEscape;
}
unlock() {
this.locked = false;
this.allowRoot = null;
this.onEscape = undefined;
}
isLocked() {
return this.locked;
}
isInsideAllowed(e) {
const root = this.allowRoot;
if (!root) return false;
if (typeof e.composedPath === 'function') {
const path = e.composedPath();
if (path && path.length > 0) return path.includes(root);
}
const target = e.target;
return Boolean(target && typeof root.contains === 'function' && root.contains(target));
}
block(e, preventDefault = true) {
if (preventDefault && e.cancelable !== false) e.preventDefault();
e.stopPropagation();
e.stopImmediatePropagation();
}
handlePointer(e) {
if (!this.locked || this.isInsideAllowed(e)) return;
this.block(e);
}
handleWheel(e) {
if (!this.locked) return;
if (this.isInsideAllowed(e) && typeof e.composedPath === 'function') {
const scroller = e.composedPath().find(
(n) => (n)?.hasAttribute?.('data-ajeito-scroll')
);
if (scroller) scroller.scrollTop += Number(e.deltaY) || 0;
}
this.block(e);
}
focusables() {
const root = this.allowRoot;
if (!root || typeof root.querySelectorAll !== 'function') return [];
return (Array.from(root.querySelectorAll(FOCUSABLE_SELECTOR))).filter(
(el) => !(el).disabled && el.getAttribute('tabindex') !== '-1' && !el.hasAttribute('disabled')
);
}
handleKey(e) {
if (!this.locked) return;
const inside = this.isInsideAllowed(e);
const key = typeof e.key === 'string' ? e.key : '';
if (e.type === 'keydown' && key === 'Escape' && this.onEscape && !e.isComposing) {
this.block(e);
this.onEscape();
return;
}
if (e.type === 'keydown' && key === 'Tab') {
this.block(e);
this.cycleFocus(e.shiftKey);
return;
}
const activation = inside && (key === 'Enter' || key === ' ' || key === 'Spacebar');
const browserShortcut =
/^F\d{1,2}$/.test(key) || ((e.ctrlKey || e.metaKey) && !['z', 'y', 'a'].includes(key.toLowerCase()));
this.block(e, !(activation || browserShortcut));
}
cycleFocus(backwards) {
const list = this.focusables();
const root = this.allowRoot;
if (list.length === 0) {
root?.focus?.({ preventScroll: true });
return;
}
const active = this.activeInside();
const idx = active ? list.indexOf(active) : -1;
const next = backwards
? list[idx <= 0 ? list.length - 1 : idx - 1]
: list[idx < 0 || idx >= list.length - 1 ? 0 : idx + 1];
next.focus?.({ preventScroll: true });
}
activeInside() {
const root = this.allowRoot;
if (!root) return null;
const rootNode = typeof root.getRootNode === 'function' ? (root.getRootNode()) : null;
const active = (rootNode && (rootNode).activeElement);
return active && typeof root.contains === 'function' && root.contains(active) ? active : null;
}
handleFocusIn(e) {
if (!this.locked || this.isInsideAllowed(e)) return;
e.stopImmediatePropagation();
this.allowRoot?.focus?.({ preventScroll: true });
}
destroy() {
const win = this.win;
this.unlock();
if (!win || typeof win.removeEventListener !== 'function') return;
for (const name of POINTER_EVENTS) win.removeEventListener(name, this.onPointer, true);
win.removeEventListener('wheel', this.onWheel, true);
for (const name of KEY_EVENTS) win.removeEventListener(name, this.onKey, true);
win.removeEventListener('focusin', this.onFocusIn, true);
}
}
const PAGE_INSTANCES_MAX_MATCHES = 500;
const PAGE_INSTANCES_MAX_SCAN = 6000;
  
function ownFiber(el) {
let keys;
try {
keys = Object.keys(el);
} catch {
return null;
}
for (const key of keys) {
if (key.startsWith('__reactFiber$') || key.startsWith('__reactInternalInstance$')) {
return (el)[key] || null;
}
}
return null;
}
function sourceOf(fiber) {
const src = fiber && fiber._debugSource;
if (src && src.fileName) {
return `${normalizeSourceFilePath(src.fileName) || ''}:${typeof src.lineNumber === 'number' ? src.lineNumber : ''}`;
}
const stack = fiber && fiber._debugStack;
if (stack && typeof stack.stack === 'string') {
const parsed = parseReact19DebugStack(stack.stack);
if (parsed.fileName) return `${parsed.fileName}:${parsed.lineNumber ?? ''}`;
}
return '';
}
function componentFileOf(fiber) {
const src = fiber._debugSource || fiber._debugOwner?._debugSource;
if (src && src.fileName) return normalizeSourceFilePath(src.fileName) || '';
const stack = fiber._debugStack;
if (stack && typeof stack.stack === 'string') return parseReact19DebugStack(stack.stack).fileName || '';
return '';
}
function normalizeClassList(value) {
const list = String(value || '')
.split(/\s+/)
.filter((c) => c && !c.startsWith('ajeito-'));
return [...new Set(list)].sort().join(' ');
}
function classAttrOf(el) {
if (typeof el.getAttribute === 'function') {
const attr = el.getAttribute('class');
if (attr !== null && attr !== undefined) return attr;
}
return typeof el.className === 'string' ? el.className : '';
}
function signatureOf(el, originalClasses) {
const tag = String(el.tagName || '').toLowerCase();
const host = ownFiber(el);
if (host) {
let curr = host.return;
let guard = 0;
while (curr && guard++ < 200) {
const name = getFiberComponentName(curr);
if (name && !isFrameworkInternalComponent(name)) {
return { strategy: 'component', key: `${tag}|${name}|${componentFileOf(curr)}|${sourceOf(host)}` };
}
curr = curr.return;
}
}
const classes = normalizeClassList(originalClasses ?? classAttrOf(el));
return { strategy: 'classes', key: classes ? `${tag}|${classes}` : null };
}
function isCanvasNode(el) {
try {
return Boolean(typeof el.closest === 'function' && el.closest('#ajeito-root, [data-ajeito-ignore]'));
} catch {
return false;
}
}
function findPageInstances(el, options = {}) {
const self = { count: 1, matchStrategy: 'classes', elements: [el] };
if (!el || !el.tagName) return self;
const sig = signatureOf(el, options.originalClasses);
self.matchStrategy = sig.strategy;
if (!sig.key) return self;
const doc = options.root ?? (typeof document !== 'undefined' ? document : null);
if (!doc || typeof doc.querySelectorAll !== 'function') return self;
let candidates;
try {
candidates = doc.querySelectorAll(String(el.tagName).toLowerCase());
} catch {
return self;
}
const elements = [];
let sawSelf = false;
const limit = Math.min(candidates.length, PAGE_INSTANCES_MAX_SCAN);
for (let i = 0; i < limit && elements.length < PAGE_INSTANCES_MAX_MATCHES; i++) {
const cand = candidates[i];
if (cand === el) {
sawSelf = true;
elements.push(el);
continue;
}
if (isCanvasNode(cand)) continue;
const other = signatureOf(cand);
if (other.strategy === sig.strategy && other.key === sig.key) elements.push(cand);
}
if (!sawSelf) {
if (elements.length >= PAGE_INSTANCES_MAX_MATCHES) elements.pop();
elements.unshift(el);
}
return { count: elements.length, matchStrategy: sig.strategy, elements };
}
function formatElapsed(ms) {
const seconds = Math.max(0, Math.floor(ms / 1000));
return `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;
}
class ApplyLock {
container;
deps;
state = null;
root = null;
tick;
previousFocus = null;
constructor(container, deps) {
this.container = container;
this.deps = deps;
}
isLocked() {
return this.state !== null;
}
matches(id) {
return this.state?.attemptId === id;
}
now() {
return this.deps.now?.() ?? Date.now();
}
open(payload, startedAt = this.now()) {
if (this.state) return;
this.state = {
attemptId: payload.attemptId,
sessionId: payload.sessionId,
startedAt
};
this.previousFocus = this.container.activeElement || document.activeElement;
const root = document.createElement('div');
root.className = 'ajeito-apply-lock';
root.setAttribute('data-ajeito-ignore', 'true');
root.innerHTML = `
      <div class="ajeito-apply-lock-card" role="dialog" aria-modal="true" aria-labelledby="ajeito-apply-lock-title" aria-describedby="ajeito-apply-lock-status" tabindex="-1">
        <div class="ajeito-apply-lock-head">
          <span class="ajeito-apply-lock-spinner" aria-hidden="true"></span>
          <h2 class="ajeito-apply-lock-title" id="ajeito-apply-lock-title">Aplicando no código</h2>
          <span class="ajeito-apply-lock-timer" role="timer" aria-label="Tempo decorrido"></span>
        </div>
        <p class="ajeito-apply-lock-status" id="ajeito-apply-lock-status" aria-live="polite"></p>
        <div class="ajeito-apply-lock-plan">
          <div class="ajeito-apply-lock-plan-label">Alterações enviadas</div>
          <ul class="ajeito-apply-plan-list" data-ajeito-scroll="true">${renderApplyPlanHtml(buildApplyPlan(payload))}</ul>
        </div>
        <p class="ajeito-apply-lock-help">Você pode liberar a tela enquanto o agente continua aplicando.</p>
        <div class="ajeito-apply-lock-actions">
          <button type="button" class="ajeito-btn ajeito-btn--lg ajeito-apply-lock-release" id="ajeito-apply-lock-release">Liberar tela</button>
        </div>
      </div>`;
this.container.appendChild(root);
this.root = root;
root.querySelector('#ajeito-apply-lock-release')?.addEventListener('click', ()=>this.release('user'));
const card = root.querySelector('.ajeito-apply-lock-card');
if (card) {
this.deps.guard.lock(card, ()=>this.release('user'));
card.focus({
preventScroll: true
});
}
this.renderState();
this.tick = setInterval(()=>this.renderTimer(), 1000);
this.deps.onLockChange?.(true);
}
handleApplyStatus(event) {
const current = this.state;
if (!current || !event?.phase || event.attemptId !== current.attemptId) return;
if (event.sessionId && event.sessionId !== current.sessionId) return;
if (event.phase === 'failed' || event.phase === 'done') {
this.release(event.phase, event.message);
return;
}
if (event.phase === 'working') this.renderState(event.message);
}
release(reason, message, toast = true) {
if (!this.state) return;
const id = this.state.attemptId;
this.state = null;
clearInterval(this.tick);
this.deps.guard.unlock();
this.root?.remove();
this.root = null;
if (this.previousFocus?.isConnected) this.previousFocus.focus({
preventScroll: true
});
this.previousFocus = null;
this.deps.onLockChange?.(false);
if (id && reason === 'user') this.deps.onRelease?.(id);
if (!toast) return;
if (reason === 'done') this.deps.onToast(message || 'Código atualizado.', 'success', 4000);
else if (reason === 'failed') this.deps.onToast(message || 'O agente não conseguiu aplicar.', 'error', 6000);
else if (reason === 'user') this.deps.onToast('Tela liberada. O agente pode continuar aplicando.', 'info', 3500);
}
renderState(message) {
if (!this.state || !this.root) return;
const status = this.root.querySelector('.ajeito-apply-lock-status');
if (status) status.textContent = message || 'O agente está editando os arquivos.';
this.renderTimer();
}
renderTimer() {
const timer = this.root?.querySelector('.ajeito-apply-lock-timer');
if (timer && this.state) timer.textContent = formatElapsed(this.now() - this.state.startedAt);
}
}
const REFERENCE_RULER_SIZE = 24;
const REFERENCE_TICK_INTERVAL = 100;
const REFERENCE_GUIDE_LABELS = { x: 'vertical', y: 'horizontal' };
class ReferenceGuides {
element = document.createElement('section');
rulers;
ticks;
guides = [];
editMode = false;
enabled = false;
storageKey = '';
frame = 0;
dragCancel = null;
constructor(overlay) {
this.element.className = 'ajeito-reference-guides';
this.element.setAttribute('aria-label', 'Guias de referência');
this.element.hidden = true;
this.element.style.setProperty('--ajeito-ruler-size', `${REFERENCE_RULER_SIZE}px`);
this.rulers = { x: this.createRuler('x'), y: this.createRuler('y') };
this.ticks = { x: document.createElement('span'), y: document.createElement('span') };
for (const axis of ['x', 'y']) {
this.ticks[axis].setAttribute('aria-hidden', 'true');
this.rulers[axis].append(this.ticks[axis]);
this.element.append(this.rulers[axis]);
}
overlay.prepend(this.element);
window.addEventListener('scroll', () => this.scheduleDraw(), { passive: true });
window.addEventListener('resize', () => this.scheduleDraw());
window.addEventListener('popstate', () => this.loadPage());
const navigation = (window).navigation;
if (navigation) navigation.addEventListener('currententrychange', () => this.loadPage());
else if (typeof MutationObserver !== 'undefined' && document.body) {
const observer = new MutationObserver(() => this.loadPage());
observer.observe(document.body, { childList: true, subtree: true });
}
}
setEditMode(enabled) {
this.editMode = enabled;
this.loadPage();
this.updateVisibility();
}
isEnabled() {
this.loadPage();
return this.enabled;
}
reload() {
this.storageKey = '';
this.loadPage();
}
toggle() {
this.loadPage();
this.enabled = !this.enabled;
this.updateVisibility();
this.save();
}
cancelDrag() {
const cancel = this.dragCancel;
if (!cancel) return false;
cancel();
return true;
}
loadPage() {
const key = `ajeito:reference-guides:${window.location.pathname}`;
if (this.storageKey === key) return;
this.cancelDrag();
for (const guide of this.guides.splice(0)) guide.element.remove();
this.storageKey = key;
this.enabled = false;
try {
const state = JSON.parse(window.localStorage.getItem(key) ?? 'null');
this.enabled = state?.enabled === true;
if (Array.isArray(state?.guides)) {
for (const guide of state.guides) {
if ((guide?.axis === 'x' || guide?.axis === 'y') && Number.isFinite(guide.position)) {
this.guides.push(this.createGuide(guide.axis, guide.position));
}
}
}
} catch {  }
this.updateVisibility();
}
save() {
const guides = this.guides.map(({ axis, position }) => ({ axis, position }));
try {
window.localStorage.setItem(this.storageKey, JSON.stringify({ enabled: this.enabled, guides }));
} catch {  }
}
updateVisibility() {
this.element.hidden = !(this.editMode && this.enabled);
if (this.element.hidden) this.cancelDrag();
else this.scheduleDraw();
}
createRuler(axis) {
const ruler = document.createElement('button');
ruler.type = 'button';
ruler.className = `ajeito-reference-ruler ajeito-reference-ruler--${axis}`;
const label = `Adicionar guia ${REFERENCE_GUIDE_LABELS[axis]}`;
ruler.setAttribute('aria-label', label);
ruler.title = `${label}. Arraste da régua ou pressione Enter.`;
ruler.addEventListener('pointerdown', (event) => this.startDrag(event, ruler, axis));
ruler.addEventListener('click', (event) => {
if (event.detail !== 0) return;
const position = this.toPagePosition(axis, this.viewportEnd(axis) / 2);
const guide = this.createGuide(axis, position);
this.guides.push(guide);
this.save();
guide.marker.focus({ preventScroll: true });
});
return ruler;
}
createGuide(axis, position) {
const element = document.createElement('div');
element.className = `ajeito-reference-guide ajeito-reference-guide--${axis}`;
const marker = document.createElement('button');
marker.type = 'button';
marker.className = 'ajeito-reference-marker';
const guide = { axis, position, element, marker };
marker.addEventListener('pointerdown', (event) => this.startDrag(event, marker, axis, guide));
marker.addEventListener('keydown', (event) => this.onGuideKey(event, guide));
element.append(marker);
this.element.append(element);
this.drawGuide(guide);
return guide;
}
startDrag(event, target, axis, existing) {
if (!event.isPrimary || event.button !== 0 || this.dragCancel) return;
event.preventDefault();
target.focus({ preventScroll: true });
target.setPointerCapture(event.pointerId);
const start = this.toPagePosition(axis, this.clientPosition(axis, event));
const original = existing?.position ?? start;
const offset = original - start;
const guide = existing ?? this.createGuide(axis, original);
guide.marker.dataset.dragging = 'true';
const positionAt = (e) => this.toPagePosition(axis, this.clientPosition(axis, e)) + offset;
const drawAt = (e) => {
guide.position = positionAt(e);
this.drawGuide(guide);
};
const restore = () => {
delete guide.marker.dataset.dragging;
if (!existing) guide.element.remove();
else {
guide.position = original;
this.drawGuide(guide);
}
};
const stopTracking = listenForDrag(event.pointerId, drawAt, (end) => {
this.dragCancel = null;
const crossesPage = end && (existing || (this.isOnPage('x', end.clientX) && this.isOnPage('y', end.clientY)));
if (!end || !crossesPage || !this.isOnPage(axis, positionAt(end) - this.scrollOffset(axis))) {
restore();
return;
}
drawAt(end);
delete guide.marker.dataset.dragging;
if (!existing) this.guides.push(guide);
this.save();
guide.marker.focus({ preventScroll: true });
});
this.dragCancel = () => {
this.dragCancel = null;
stopTracking();
if (target.hasPointerCapture(event.pointerId)) target.releasePointerCapture(event.pointerId);
restore();
};
}
onGuideKey(event, guide) {
if (event.isComposing || event.altKey || event.ctrlKey || event.metaKey) return;
if (event.key === 'Delete' || event.key === 'Backspace') {
event.preventDefault();
this.cancelDrag();
this.guides.splice(this.guides.indexOf(guide), 1);
guide.element.remove();
this.save();
this.rulers[guide.axis].focus({ preventScroll: true });
return;
}
const [start, end] = guide.axis === 'x' ? ['ArrowLeft', 'ArrowRight'] : ['ArrowUp', 'ArrowDown'];
if (event.key !== start && event.key !== end) return;
event.preventDefault();
this.cancelDrag();
const step = (event.shiftKey ? 8 : 1) * (event.key === start ? -1 : 1);
const next = guide.position + step;
if (!this.isOnPage(guide.axis, next - this.scrollOffset(guide.axis))) return;
guide.position = next;
this.drawGuide(guide);
this.save();
}
scheduleDraw() {
if (this.element.hidden || this.frame) return;
this.frame = requestAnimationFrame(() => {
this.frame = 0;
this.loadPage();
if (this.element.hidden) return;
this.drawRuler('x');
this.drawRuler('y');
for (const guide of this.guides) this.drawGuide(guide);
});
}
drawRuler(axis) {
const rulerAxis = axis === 'x' ? 'y' : 'x';
const scroll = this.scrollOffset(rulerAxis);
const position = -REFERENCE_RULER_SIZE - scroll;
const first = Math.ceil(-position / REFERENCE_TICK_INTERVAL) * REFERENCE_TICK_INTERVAL;
const ticks = this.ticks[axis];
const fragment = document.createDocumentFragment();
for (let value = first; value + position < this.viewportEnd(rulerAxis) - REFERENCE_RULER_SIZE; value += REFERENCE_TICK_INTERVAL) {
const label = document.createElement('span');
label.textContent = String(value);
label.style.setProperty('--ajeito-ruler-position', `${value + position}px`);
fragment.append(label);
}
this.rulers[axis].style.setProperty('--ajeito-ruler-position', `${position % 10}px`);
ticks.replaceChildren(fragment);
}
drawGuide(guide) {
const clientPosition = guide.position - this.scrollOffset(guide.axis);
guide.element.hidden = !this.isOnPage(guide.axis, clientPosition);
guide.element.style.setProperty('--ajeito-guide-position', `${clientPosition}px`);
const label = `Guia ${REFERENCE_GUIDE_LABELS[guide.axis]} · ${guide.position} px`;
guide.marker.setAttribute('aria-label', label);
guide.marker.title = `${label}. Arraste ou use as setas. Pressione Delete para remover.`;
guide.marker.dataset.positionLabel = `${guide.position} px`;
}
clientPosition(axis, event) {
return axis === 'x' ? event.clientX : event.clientY;
}
scrollOffset(axis) {
return axis === 'x' ? window.scrollX : window.scrollY;
}
toPagePosition(axis, position) {
return Math.round(position + this.scrollOffset(axis));
}
viewportEnd(axis) {
return axis === 'x' ? document.documentElement.clientWidth : document.documentElement.clientHeight;
}
isOnPage(axis, position) {
return position >= REFERENCE_RULER_SIZE && position < this.viewportEnd(axis);
}
}
class ContainerGuides {
overlay;
route = '';
settings = new Map();
layers = new Map();
observed = new Set();
observer = new ResizeObserver(()=>this.schedule());
enabled = false;
frame = 0;
constructor(overlay) {
this.overlay = overlay;
window.addEventListener('scroll', ()=>this.schedule(), true);
window.addEventListener('resize', ()=>this.schedule());
window.addEventListener('popstate', ()=>this.schedule());
const navigation = window.navigation;
navigation?.addEventListener('currententrychange', ()=>this.schedule());
new MutationObserver(()=>this.schedule()).observe(document.body, {
childList: true,
subtree: true
});
}
setEditMode(enabled) {
this.enabled = enabled;
this.draw();
}
reload() {
this.route = '';
this.draw();
}
get(el) {
this.loadPage();
return this.settings.get(buildDeterministicSelector(el));
}
set(el, value) {
this.loadPage();
const selector = buildDeterministicSelector(el);
if (!selector) return;
if (value) this.settings.set(selector, value);
else this.settings.delete(selector);
try {
localStorage.setItem(this.route, JSON.stringify([
...this.settings
]));
} catch  {}
this.draw();
}
schedule() {
if (!this.enabled || this.frame) return;
this.frame = requestAnimationFrame(()=>{
this.frame = 0;
this.draw();
});
}
loadPage() {
const key = `ajeito:container-guides:${location.pathname}`;
if (key === this.route) return;
this.route = key;
this.settings.clear();
try {
const entries = JSON.parse(localStorage.getItem(key) || 'null');
if (!Array.isArray(entries)) return;
for (const entry of entries){
if (!Array.isArray(entry) || typeof entry[0] !== 'string') continue;
const value = entry[1];
if (value && [
value.columns,
value.rows
].every((n)=>Number.isInteger(n) && n >= 1 && n <= 24) && Number.isFinite(value.gap) && value.gap >= 0 && value.gap <= 256) {
this.settings.set(entry[0], value);
}
}
} catch  {}
}
draw() {
this.loadPage();
const visible = new Set();
const used = new Set();
if (this.enabled) {
for (const [selector, { columns, rows, gap }] of this.settings){
let el;
try {
el = document.querySelector(selector);
} catch  {
continue;
}
if (!el || !el.getClientRects().length) continue;
const rect = el.getBoundingClientRect();
let layer = this.layers.get(selector);
if (!layer) {
layer = document.createElement('div');
layer.className = 'ajeito-container-guide';
layer.setAttribute('aria-hidden', 'true');
this.overlay.prepend(layer);
this.layers.set(selector, layer);
}
visible.add(selector);
used.add(el);
Object.assign(layer.style, {
left: `${rect.left}px`,
top: `${rect.top}px`,
width: `${rect.width}px`,
height: `${rect.height}px`,
gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`,
gridTemplateRows: `repeat(${rows}, minmax(0, 1fr))`,
columnGap: `${Math.min(gap, rect.width / columns)}px`,
rowGap: `${Math.min(gap, rect.height / rows)}px`
});
if (layer.children.length !== columns * rows) {
layer.replaceChildren(...Array.from({
length: columns * rows
}, ()=>document.createElement('i')));
}
}
}
for (const [selector, layer] of this.layers){
if (!visible.has(selector)) {
layer.remove();
this.layers.delete(selector);
}
}
for (const el of this.observed)if (!used.has(el)) this.observer.unobserve(el);
for (const el of used)if (!this.observed.has(el)) this.observer.observe(el);
this.observed = used;
}
}
const AJEITO_BOOT_SCRIPT =
typeof document !== 'undefined' ? findAjeitoScriptTag(document, document.currentScript) : null;
class AjeitoCanvasApp {
shadowHost;
store;
shield;
selectionEngine;
overlay;
gizmos;
dragEngine;
hud;
topbar;
layersDrawer;
sseClient;
interactionLock;
applyLock;
referenceGuides;
screenPreview;
pendingMove = null;
blockedByRuntimeGuard = false;
constructor() {
const guard = checkRuntimeEnvironment(typeof window !== 'undefined' ? window : undefined, AJEITO_BOOT_SCRIPT);
if (!guard.allowed) {
this.blockedByRuntimeGuard = true;
if (typeof window !== 'undefined' && !window.__AJEITO_GUARD_WARNED__) {
window.__AJEITO_GUARD_WARNED__ = true;
console.warn(buildRuntimeGuardWarning(guard.hostname));
}
return;
}
this.interactionLock = new InteractionLock(window);
AjeitoCanvasApp.suppressAstroDevToolbar();
this.shadowHost = new ShadowHost();
this.referenceGuides = new ReferenceGuides(this.shadowHost.getOverlayLayer());
this.store = new SessionStore();
const sharedDraft = screenPreviewDraftKey();
if (sharedDraft) this.store.setStorageKey(sharedDraft);
else this.store.isolateTabDraft();
const serverUrl = resolveAjeitoServerUrl(AJEITO_BOOT_SCRIPT);
this.shield = new EventShield({
onUndoShortcut: () => this.handleUndo(),
onRedoShortcut: () => this.handleRedo(),
onEscapePressed: () => {
if (this.referenceGuides.cancelDrag() || this.hud.gridTrackEditor?.cancelDrag()) return;
if (this.pendingMove) {
this.pendingMove = null;
this.shadowHost.showToast('Movimentação cancelada.', 'info');
return;
}
if (this.topbar?.dismissInner()) return;
if (this.hud.activeScrub) { this.hud.activeScrub.cancel(); return; }
if (this.hud.openMenu) {
const trigger = this.hud.openMenu.trigger;
this.hud.closeFieldMenu();
trigger.focus({ preventScroll: true });
return;
}
if (this.layersDrawer?.isDrawerOpen() && this.layersDrawer.hasFocus()) { this.layersDrawer.close(); return; }
const focused = this.shadowHost.getShadowRoot().activeElement;
const details = focused?.closest('details[open]');
if (details) {
details.open = false;
details.querySelector('summary')?.focus();
return;
}
if (focused && this.hud.hudEl.contains(focused)) { this.hud.onClose?.(); return; }
this.clearSelection();
},
onArrowNudge: (dx, dy, isShiftHeld) => this.handleKeyboardNudge(dx, dy, isShiftHeld),
onToggleLayersShortcut: () => this.toggleLayersDrawer(),
onSelectParentShortcut: () => {
const res = this.selectionEngine.selectParentComponentOrElement();
if (res) {
this.shadowHost.showToast(`Pai: ${res.isComponent ? res.name : `<${res.name}>`} (Shift+Enter)`, 'info', 1800);
} else {
this.shadowHost.showToast('Já está no topo da hierarquia.', 'info', 1500);
}
},
onSelectChildShortcut: () => {
const res = this.selectionEngine.selectChildComponentOrElement();
if (res) {
this.shadowHost.showToast(`Filho: ${res.isComponent ? res.name : `<${res.name}>`} (Enter)`, 'info', 1800);
} else {
this.shadowHost.showToast('Este elemento não tem filhos.', 'info', 1500);
}
},
});
this.overlay = new SelectionOverlay(
this.shadowHost.getOverlayLayer(),
this.store,
(resizedEl) => {
this.gizmos.syncPositions();
if (this.hud.activeElement === resizedEl) this.hud.refresh();
},
(ancestorEl) => {
this.selectionEngine.selectElementProgrammatically(ancestorEl);
},
(event) => {
this.dragEngine.startDrag(event.clientX, event.clientY, {
pointerId: event.pointerId,
shiftKey: event.shiftKey,
altKey: event.altKey,
});
}
);
this.gizmos = new GizmoHandles(
this.shadowHost.getOverlayLayer(),
this.store,
() => {
this.overlay.scheduleSync();
this.hud.refresh();
}
);
this.dragEngine = new DragEngine(
this.shadowHost.getOverlayLayer(),
this.store,
() => {
this.overlay.scheduleSync();
this.gizmos.syncPositions();
this.hud.refresh();
},
(msg, variant) => this.shadowHost.showToast(msg, variant)
);
this.hud = new FloatingHUD(
this.shadowHost.getUILayer(),
this.store,
this.shield,
() => {
this.refreshInstanceOutlines();
this.overlay.scheduleSync();
this.gizmos.syncPositions();
},
(ancestorEl) => {
this.selectionEngine.selectElementProgrammatically(ancestorEl);
},
() => {
const res = this.selectionEngine.selectParentComponentOrElement();
if (res) {
this.shadowHost.showToast(`Pai: ${res.isComponent ? res.name : `<${res.name}>`} (Shift+Enter)`, 'info', 1800);
}
},
() => {
const res = this.selectionEngine.selectChildComponentOrElement();
if (res) {
this.shadowHost.showToast(`Filho: ${res.isComponent ? res.name : `<${res.name}>`} (Enter)`, 'info', 1800);
}
},
(msg, variant) => this.shadowHost.showToast(msg, variant)
);
this.selectionEngine = new SelectionEngine({
isMultiSelectMode: () => this.topbar.isMultiSelectMode(),
onHoverChange: (el) => {
this.overlay.setHoveredElement(el);
},
onSelectChange: (el, listCtx, allSelected) => {
if (el && this.pendingMove && !this.pendingMove.includes(el)) {
const targets = this.pendingMove;
this.pendingMove = null;
if (this.commitStructure({ type: 'move', targets, parent: el })) return;
this.pendingMove = targets;
}
const selectionList = allSelected && allSelected.length > 0 ? allSelected : (el ? [el] : []);
this.hud.gridTrackEditor?.keepForSelection(el);
this.notifySelectionBoundary(el);
this.syncPageInstances(el, listCtx);
this.overlay.setSelectedElement(el, selectionList);
this.gizmos.setSelectedElement(el);
this.dragEngine.setSelectedElement(el);
this.hud.showForElement(el, listCtx, selectionList);
this.layersDrawer?.syncSelection(selectionList, el);
this.topbar?.setHasSelection(Boolean(el));
},
onDoubleClickInlineEdit: (el) => {
this.hud.enableInlineTextEdit(el);
this.shadowHost.showToast('Editando texto · Enter confirma, Esc cancela', 'info');
},
onPointerDownOnSelection: (x, y, mods) => {
this.dragEngine.startDrag(x, y, mods);
},
});
this.dragEngine.setInlineEditingProbe(() => this.hud.isInlineEditing());
this.layersDrawer = new LayersDrawer(
this.shadowHost.getUILayer(),
this.selectionEngine,
this.store,
{
onHoverElement: (el) => this.overlay.setHoveredElement(el),
onToast: (msg, variant) => this.shadowHost.showToast(msg, variant),
onEditSelection: () => this.hud.hudEl.querySelector('[role="tab"][aria-selected="true"]')?.focus(),
onStateChange: (isOpen) => {
this.topbar.setLayersOpen(isOpen);
if (!isOpen) this.topbar.focusControl('ajeito-btn-layers');
},
}
);
this.hud.onClose = () => {
this.clearSelection();
this.topbar.focusControl('ajeito-btn-layers');
};
this.hud.onResizeDimension = (el, dimension, value) => this.overlay.resizeDimension(el, dimension, value);
this.hud.gridTrackEditor = new GridTrackEditor(this.shadowHost.getOverlayLayer(), this.store, () => {
this.overlay.scheduleSync();
this.gizmos.syncPositions();
this.hud.refresh();
});
this.dragEngine.editsGridPlacement = (parent) => Boolean(this.hud.gridTrackEditor?.editsItemsIn(parent));
this.hud.containerGuides = new ContainerGuides(this.shadowHost.getOverlayLayer());
this.store.onChange(() => this.hud.containerGuides?.schedule());
this.hud.onStructureEdit = (edit) => this.handleStructureEdit(edit);
if (!isScreenPreviewFrame()) {
this.screenPreview = new ScreenPreview(this.shadowHost.getUILayer(), AJEITO_BOOT_SCRIPT,
() => {
if (this.applyLock.isLocked() || !this.topbar.canShowApplyOverlay()) return null;
this.clearSelection();
if (!this.store.persistToLocalStorage()) {
this.shadowHost.showToast('Ative o armazenamento local para levar o rascunho à prévia.', 'warning');
return null;
}
this.store.enableAutoPersistence(false);
this.sseClient.disconnect();
this.setEditMode(false);
return this.store.getStorageKey();
},
(hadEditor) => {
this.store.enableAutoPersistence();
if (hadEditor) {
this.store.clearSession(true, true);
this.store.restoreFromLocalStorage();
this.referenceGuides.reload();
this.hud.containerGuides?.reload();
}
this.topbar.render();
this.setEditMode(this.store.isEditMode());
this.sseClient.connect();
this.topbar.restoreAttempts();
this.topbar.focusControl('ajeito-btn-more');
},
(message) => this.shadowHost.showToast(message, 'warning'));
}
this.topbar = new TopBarBridge(
this.shadowHost.getUILayer(),
this.store,
{
onToggleEditMode: (enabled) => this.setEditMode(enabled),
onToggleLayers: () => this.toggleLayersDrawer(),
onToggleReferenceGuides: () => this.referenceGuides.toggle(),
areReferenceGuidesEnabled: () => this.referenceGuides.isEnabled(),
onScreenPreview: this.screenPreview ? () => this.screenPreview?.open() : undefined,
onSelectParent: () => {
const parent = this.selectionEngine.selectParentElement();
if (!parent) {
this.shadowHost.showToast('Já está no elemento raiz.', 'info');
}
},
onUndo: () => this.handleUndo(),
onRedo: () => this.handleRedo(),
onClearSession: () => this.handleClearSession(),
onToast: (msg, variant, durationMs) => this.shadowHost.showToast(msg, variant, durationMs),
onApplyChange: (attempt) => {
if (!attempt.released && this.topbar.canShowApplyOverlay() && !this.applyLock.isLocked() && attempt.payload &&
this.store.getModificationCount() === 0 && !this.hud.isInlineEditing() &&
attempt.phase === 'working') {
this.applyLock.open(attempt.payload, attempt.workingAt ?? attempt.startedAt);
}
if (!this.applyLock.matches(attempt.id)) return;
if (attempt.phase === 'uncertain') this.applyLock.release('timeout', null, false);
else if (attempt.phase !== 'sending') this.applyLock.handleApplyStatus({
attemptId: attempt.id, sessionId: attempt.sessionId, phase: attempt.phase, message: attempt.message,
});
},
},
serverUrl
);
this.applyLock = new ApplyLock(this.shadowHost.getShadowRoot(), {
guard: this.interactionLock,
onToast: (msg, variant, durationMs) => this.shadowHost.showToast(msg, variant, durationMs),
onLockChange: (locked) => {
this.topbar.setApplyLocked(locked);
if (locked) this.referenceGuides.cancelDrag();
if (!locked && !this.shadowHost.getShadowRoot().activeElement) this.topbar.focusControl('ajeito-btn-apply');
},
onRelease: (id) => this.topbar.releaseApply(id),
});
this.store.setPageInstanceCounter((el, rec) => {
const res = findPageInstances(el, { originalClasses: rec.originalClasses });
return { count: res.count, matchStrategy: res.matchStrategy };
});
this.sseClient = new AjeitoSSEClient({
serverUrl,
onStatusChange: (connected) => {
this.topbar.setSSEStatus(connected);
},
});
this.sseClient.on('agent-listening', (data) => {
this.topbar.setAgentListeners(data && typeof data.listeners === 'number' ? data.listeners : null, data?.automatic === true);
});
this.sseClient.on('agent-status', (data) => {
if (data && data.message) {
this.topbar.setAgentStatus(data.message);
}
});
this.sseClient.on('apply-status', (data) => {
this.topbar.handleApplyStatus(data);
});
this.sseClient.on('toast', (data) => {
if (data?.message && (!data.attemptId || this.topbar.ownsAttempt(data.attemptId))) {
this.shadowHost.showToast(data.message, data.type || 'info', data.durationMs || 2500);
}
});
this.sseClient.on('reload', () => {
loadTailwindV4ThemeColors(document, window);
this.overlay.scheduleSync();
this.gizmos.syncPositions();
this.hud.refresh();
});
this.sseClient.on('highlight', (data) => {
if (data && typeof data.selector === 'string' && data.selector) {
let target = null;
try {
target = document.querySelector(data.selector);
} catch {
this.shadowHost.showToast(`Seletor inválido recebido do agente: ${data.selector}`, 'warning');
return;
}
if (target instanceof HTMLElement) {
this.selectionEngine.selectElementProgrammatically(target);
target.scrollIntoView({ behavior: 'smooth', block: 'center' });
}
}
});
this.sseClient.connect();
this.loadProjectTheme();
window.addEventListener('load', () => this.loadProjectTheme(false), { once: true });
const restored = this.store.restoreFromLocalStorage();
this.topbar.restoreAttempts();
this.setEditMode(this.store.isEditMode());
if (restored) {
const restoredCount = this.store.getModificationCount();
this.shadowHost.showToast(
`Sessão restaurada · ${restoredCount} ${restoredCount === 1 ? 'elemento' : 'elementos'}`,
'info',
3000
);
} else {
this.shadowHost.showToast(SELECT_ELEMENT_HINT, 'info');
}
}
lastBoundaryNotified = null;
instanceOutlineOwner = null;
instanceOutlineOthers = [];
listOutlineOthers = [];
notifySelectionBoundary(el) {
if (!el) {
this.lastBoundaryNotified = null;
return;
}
let boundary = null;
try {
boundary = describeSelectionBoundary(el, (host) => buildDeterministicSelector(host));
} catch {
return;
}
if (!boundary) return;
this.store.setBoundaryContext(el, boundary);
if (this.lastBoundaryNotified === el) return;
this.lastBoundaryNotified = el;
this.shadowHost.showToast(boundary.warning, boundary.kind === 'iframe' ? 'warning' : 'info', 4500);
console.info(`[Ajeito] ${boundary.warning}`);
}
syncPageInstances(el, listCtx) {
this.instanceOutlineOwner = el;
this.instanceOutlineOthers = [];
this.listOutlineOthers = [];
if (!el) {
this.overlay.setPageInstances([]);
return;
}
try {
const rec = this.store.ensureRecord(el, listCtx ?? null);
const res = findPageInstances(el, { originalClasses: rec.originalClasses });
rec.pageInstances = { count: res.count, matchStrategy: res.matchStrategy };
this.instanceOutlineOthers = res.elements.filter((other) => other !== el);
SelectionEngine.detectListContext(el, (item, peers) => {
const path = [];
for (let child = el; child !== item && child.parentElement; child = child.parentElement) {
path.unshift(Array.from(child.parentElement.children).indexOf(child));
}
this.listOutlineOthers = peers.filter((peer) => peer !== item).flatMap((peer) => {
const counterpart = path.reduce((node, index) => node?.children[index], peer);
return counterpart instanceof HTMLElement ? [counterpart] : [];
});
});
} catch {
this.instanceOutlineOthers = [];
}
this.refreshInstanceOutlines();
}
refreshInstanceOutlines() {
const el = this.instanceOutlineOwner;
const rec = el ? this.store.getRecord(el) : undefined;
const scope = rec && resolveEffectiveScope(rec).kind;
this.overlay.setPageInstances(scope === 'list' ? this.listOutlineOthers : scope === 'page' ? this.instanceOutlineOthers : []);
}
loadProjectTheme(fetchServerConfig = true) {
try {
if (loadTailwindV4ThemeColors(document, window)) this.hud.refresh();
} catch {}
if (!fetchServerConfig) return;
loadServerTailwindTheme(this.sseClient.getServerUrl())
.then((changed) => {
if (changed) this.hud.refresh();
})
.catch(() => {});
}
static suppressAstroDevToolbar() {
if (typeof document === 'undefined') return;
if (document.getElementById('ajeito-suppress-astro')) return;
const style = document.createElement('style');
style.id = 'ajeito-suppress-astro';
style.textContent = `
      astro-dev-toolbar,
      [data-astro-dev-toolbar] {
        display: none !important;
        visibility: hidden !important;
        pointer-events: none !important;
        opacity: 0 !important;
        position: absolute !important;
        top: -99999px !important;
        left: -99999px !important;
        width: 0 !important;
        height: 0 !important;
        z-index: -99999 !important;
      }
    `;
(document.head || document.documentElement).appendChild(style);
}
setEditMode(enabled) {
this.referenceGuides.setEditMode(enabled);
this.hud.containerGuides?.setEditMode(enabled);
if (enabled) {
this.selectionEngine.enable();
this.shield.enable();
this.dragEngine.enable();
} else {
this.pendingMove = null;
this.shield.disable();
this.selectionEngine.disable();
this.dragEngine.disable();
this.clearSelection();
}
}
clearSelection() {
this.selectionEngine.clearSelection();
}
handleStructureEdit(edit) {
if (edit.type === 'move') {
this.pendingMove = edit.targets;
this.shadowHost.showToast('Selecione o container de destino no canvas ou em Camadas. Esc cancela.', 'info', 4800);
return;
}
this.pendingMove = null;
if (edit.type === 'insert') this.commitStructure(edit);
else this.commitStructure({ type: edit.type, targets: edit.targets });
}
commitStructure(edit) {
const selection = this.store.recordStructureEdit(edit);
if (!selection) {
this.shadowHost.showToast(edit.type === 'wrap' ? 'Selecione irmãos consecutivos que possam compartilhar um container.'
: 'Esta operação precisa de elementos e containers compatíveis.', 'warning');
return false;
}
this.selectionEngine.selectElementProgrammatically(selection);
this.hud.hudEl.querySelector('[role="tab"][aria-selected="true"]')?.focus();
return true;
}
toggleLayersDrawer() {
const isOpen = this.layersDrawer.toggle();
this.topbar.setLayersOpen(isOpen);
}
handleUndo() {
const restoredEl = this.store.undoLayoutEdit();
if (restoredEl) {
if (this.selectionEngine.getSelectedElements().some((el) => !el.isConnected)) {
this.selectionEngine.selectElementProgrammatically(restoredEl.isConnected ? restoredEl : null);
}
this.overlay.scheduleSync();
this.gizmos.syncPositions();
this.hud.refresh();
} else {
this.shadowHost.showToast('Nada para desfazer.', 'info');
}
}
handleRedo() {
const restoredEl = this.store.redoLayoutEdit();
if (restoredEl) {
if (this.selectionEngine.getSelectedElements().some((el) => !el.isConnected)) {
this.selectionEngine.selectElementProgrammatically(restoredEl.isConnected ? restoredEl : null);
}
this.overlay.scheduleSync();
this.gizmos.syncPositions();
this.hud.refresh();
} else {
this.shadowHost.showToast('Nada para refazer.', 'info');
}
}
handleClearSession() {
this.store.clearSession(true);
this.clearSelection();
this.overlay.scheduleSync();
this.gizmos.syncPositions();
this.hud.refresh();
this.shadowHost.showToast('Alterações descartadas.', 'info');
}
handleKeyboardNudge(dx, dy, isShiftHeld) {
const selectedList = this.selectionEngine.getSelectedElements();
if (selectedList.length === 0) return;
for (const el of selectedList) {
const parent = el.parentElement;
const computed = window.getComputedStyle(el);
const startMt = parseFloat(computed.marginTop || '0') || 0;
const startMl = parseFloat(computed.marginLeft || '0') || 0;
const nextMt = startMt + dy;
const nextMl = startMl + dx;
if (dy !== 0) {
this.store.recordStyleChange(el, 'marginTop', `${nextMt}px`, {
actionType: 'drag-nudged',
exactValueRequested: isShiftHeld,
});
}
if (dx !== 0) {
this.store.recordStyleChange(el, 'marginLeft', `${nextMl}px`, {
actionType: 'drag-nudged',
exactValueRequested: isShiftHeld,
});
}
const nudgeResult = this.store.recordNudgeOffset(el, dx, dy, isShiftHeld);
if (selectedList.length === 1) {
if (nudgeResult.layoutTranslation === 'auto-margin') {
if (nudgeResult.autoMarginDirection === 'left') {
el.style.marginLeft = 'auto';
this.store.recordStyleChange(el, 'marginLeft', 'auto', {
actionType: 'drag-nudged',
exactValueRequested: isShiftHeld,
});
} else if (nudgeResult.autoMarginDirection === 'right') {
el.style.marginRight = 'auto';
this.store.recordStyleChange(el, 'marginRight', 'auto', {
actionType: 'drag-nudged',
exactValueRequested: isShiftHeld,
});
} else if (nudgeResult.autoMarginDirection === 'top') {
el.style.marginTop = 'auto';
this.store.recordStyleChange(el, 'marginTop', 'auto', {
actionType: 'drag-nudged',
exactValueRequested: isShiftHeld,
});
} else if (nudgeResult.autoMarginDirection === 'bottom') {
el.style.marginBottom = 'auto';
this.store.recordStyleChange(el, 'marginBottom', 'auto', {
actionType: 'drag-nudged',
exactValueRequested: isShiftHeld,
});
}
} else if (nudgeResult.layoutTranslation === 'gap' && nudgeResult.gapValuePx !== undefined && parent) {
const parentComp = window.getComputedStyle(parent);
const isGrid = parentComp.display.includes('grid');
const isRow = isGrid || (parentComp.display.includes('flex') && !parentComp.flexDirection.startsWith('column'));
const prop = isGrid ? 'gap' : (isRow ? 'columnGap' : 'rowGap');
parent.style[prop] = `${nudgeResult.gapValuePx}px`;
this.store.recordStyleChange(parent, prop, `${nudgeResult.gapValuePx}px`, {
actionType: 'drag-nudged',
exactValueRequested: isShiftHeld,
});
}
}
}
const primary = this.selectionEngine.getSelectedElement();
if (primary?.parentElement && primary.parentElement !== document.body) {
this.dragEngine.showDistanceGuidesForElement(primary);
}
this.overlay.scheduleSync();
this.gizmos.syncPositions();
this.hud.refresh();
}
getStore() {
return this.store;
}
getSSEClient() {
return this.sseClient;
}
getSelectionEngine() {
return this.selectionEngine;
}
}
function mount() {
if (!window.__AJEITO_INSTANCE__) {
window.__AJEITO_INSTANCE__ = new AjeitoCanvasApp();
}
}
if (document.readyState === 'loading') {
document.addEventListener('DOMContentLoaded', mount, { once: true });
} else {
mount();
}
})();
