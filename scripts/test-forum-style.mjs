import postcss from 'postcss'

export function patchTestStyle(source, cssUrl){
 const root=postcss.parse(source.replace(/\/\* forum-local:start \*\/[\s\S]*?\/\* forum-local:end \*\//g,'').replace(/@import\s+(?:url\(\s*)?["']?https?:\/\/lamiiiia\.github\.io\/zachtomnevseeto\/forum\.css[^;]*;/gi,''))
 root.walkRules(rule=>{
  if(!rule.selectors.includes('.reactions-root') || !rule.nodes.some(node=>node.prop==='display' && node.value==='none'))return
  const visibleSelectors=rule.selectors.filter(selector=>selector!=='.reactions-root')
  if(visibleSelectors.length)rule.selectors=visibleSelectors
  else rule.remove()
 })
 const rest=root.toString().trim()
 const charset=/^@charset\s+[^;]+;\s*/i.exec(rest)?.[0]||''
 return (charset?charset.trim()+'\n':'')+`/* forum-local:start */\n@import url("${cssUrl}");\n/* forum-local:end */\n`+rest.slice(charset.length).trimStart()
}
