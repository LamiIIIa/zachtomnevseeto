import caatz from './caatz.json'
import naruto from './naruto-smilies.json'

// Stored reactions use numeric indexes. Keep Caatz in its original order.
export const smilies = [...caatz, ...naruto]
export const isNaruto = index => index >= caatz.length
export const smileName = index => isNaruto(index) ? 'Нарутосмайл ' + (index - caatz.length + 1) : 'Котик ' + (index + 1)
