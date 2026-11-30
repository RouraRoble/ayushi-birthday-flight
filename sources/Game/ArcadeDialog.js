export function el(tag, text, className) {
    const node = document.createElement(tag)
    if (text != null) node.textContent = text
    if (className) node.className = className
    return node
}
export function action(label, click) {
    const node = el('button', label)
    node.type = 'button'
    node.addEventListener('click', click)
    return node
}
export function arcadeDialog(name) {
    const previous = document.activeElement
    const dialog = el('dialog', null, 'hangar-dialog arcade-dialog')
    const title = el('h2', name)
    dialog.setAttribute('aria-label', name)
    const close = action('×', () => dialog.close())
    close.className = 'arcade-close'
    close.setAttribute('aria-label', 'Cerrar')
    const body = el('div')
    dialog.append(close, title, body)
    document.body.append(dialog)
    dialog.addEventListener('close', () => {
        dialog.remove()
        if (previous?.isConnected) previous.focus({preventScroll:true})
    }, {once:true})
    dialog.showModal()
    return {dialog, body}
}
