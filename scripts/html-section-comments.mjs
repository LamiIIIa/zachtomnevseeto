// The forum admin HTML is the source of truth. Label the blocks in place,
// including generated connections, without restoring removed snippets.
const descriptions = [
  [/^<script[^>]+\/32884\.js\b/i, 'Загрузчик дополнительных скриптов форума и пермалинков'],
  [/^<link[^>]+data-forum-text-font\b/i, 'Предзагрузка шрифтов форума'],
  [/^<style[^>]+id="forum-prepaint-style"/i, 'Стили первого отображения страницы'],
  [/^<script[^>]+\/81955\.js\b/i, 'Раннее отображение форума и настройка текста'],
  [/^<link[^>]+id="forum-style-hint"/i, 'Предзагрузка основного стиля форума'],
  [/^<script[^>]+id="forum-local-loader"/i, 'Основной дизайн и скрипты форума'],
  [/^<script\b[^>]*>\s*\(function\s*\(\)\s*\{\s*var themes\s*=/i, 'Восстановление выбранной темы оформления'],
  [/^<style\b[^>]*>\s*\.hover-blk\b/i, 'Стили блоков с содержимым при наведении'],
  [/^<style\b[^>]*>\s*#pun-announcement\b/i, 'Оформление объявления форума'],
  [/^<script[^>]+data-forum-extra="html-code-editor"/i, 'Редактор HTML-кода в сообщениях'],
  [/^<script[^>]+data-forum-extra="quote-avatars"/i, 'Аватары и имена авторов в цитатах'],
  [/^<script[^>]+data-forum-extra="profile-masks"/i, 'Маски персонажей в сообщениях'],
  [/^<script[^>]+data-forum-extra="header-inline-6126b909cf0d6a19"/i, 'Настройки полей и доступа к маскам'],
  [/^<script[^>]+data-forum-extra="footer-inline-56059ec20bd6cbd5"/i, 'Загрузчик игровых квестов'],
  [/^<script[^>]+data-forum-extra="post-stats-profile"/i, 'Подсчёт сообщений и статистика профиля'],
  [/^<script[^>]+data-forum-extra="post-stats-submit"/i, 'Обновление статистики после отправки сообщения'],
  [/^<script[^>]+\/35075\.js\b/i, 'Фоновая загрузка игровых и служебных модулей'],
]

export function stripGeneratedSectionComments(html) {
  for (const [, description] of descriptions) {
    html = html.replaceAll(`<!-- ${description} -->\n`, '')
    html = html.replaceAll(`<!-- ${description} -->\r\n`, '')
  }
  return html.replace(/<!-- Аватар в цитате V\.2 © Alex_63 \/ Ч\.2 в HTML низ -->\s*<!-- END -->\s*/g, '')
}

export function describeHtmlSections(html) {
  // Generated sections are recreated on every release. Keep their labels
  // inside the markers and avoid accumulating labels for ordinary blocks.
  let previous = ''
  return stripGeneratedSectionComments(html).replace(/<!--[\s\S]*?-->|<(script|style)\b[^>]*>[\s\S]*?<\/\1>|<link\b[^>]*>/gi, (tag) => {
    if (tag.startsWith('<!--')) {
      previous = tag
      return tag
    }
    const description = descriptions.find(([pattern]) => pattern.test(tag))?.[1]
    const comment = description && `<!-- ${description} -->`
    const alreadyLabeled = previous === comment || (
      description === 'Предзагрузка шрифтов форума' && previous === 'fonts'
    )
    previous = description === 'Предзагрузка шрифтов форума' ? 'fonts' : ''
    if (!comment || alreadyLabeled) return tag
    return comment + '\n' + tag
  })
}
