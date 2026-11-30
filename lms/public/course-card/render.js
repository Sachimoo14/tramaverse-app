import { coursePresentation, iconBase } from './presentation.js'

const node = (tag, className, text) => {
  const element = document.createElement(tag)
  element.className = className
  if (text != null) element.textContent = text
  return element
}
const icon = name => {
  const image = node('img', '')
  image.src = iconBase + name
  image.alt = ''
  image.setAttribute('aria-hidden', 'true')
  return image
}

export function renderCourseCards(container, courses, base) {
  container.classList.add('catalog-course-grid')
  container.replaceChildren(...courses.slice(0, 3).map(course => {
    const view = coursePresentation(course)
    const card = node('article', 'catalog-course-card')
    card.dataset.course = course.name
    const link = className => {
      const anchor = node('a', className)
      anchor.href = `${base}/${encodeURIComponent(course.name)}`
      anchor.target = '_top'
      return anchor
    }
    const cover = link('catalog-course-cover')
    cover.setAttribute('aria-label', course.title)
    const fallback = () => cover.replaceChildren(node('span', 'catalog-cover-title', course.title))
    if (course.image) {
      const image = node('img', '')
      image.alt = course.title
      image.addEventListener('error', fallback, {once:true})
      image.src = course.image
      cover.append(image)
    } else fallback()
    const body = node('div', 'catalog-course-body')
    const category = node('div', 'catalog-course-category')
    category.append(icon('shield0.svg'), document.createTextNode(course.category || 'Course'))
    const title = link('catalog-course-title')
    title.append(node('h3', '', course.title))
    const badges = node('div', 'catalog-course-tags')
    const firstRow = node('div', 'catalog-course-tags-row')
    badges.append(firstRow)
    for (const [index, badge] of view.badges.entries()) {
      const chip = node('span', '')
      chip.append(icon(badge.icon), document.createTextNode(badge.text))
      ;(index < 3 ? firstRow : badges).append(chip)
    }
    const prices = node('div', 'catalog-price-row')
    prices.append(node('strong', 'catalog-course-price', view.price))
    if (view.hasDiscount) {
      const original = node('del', 'catalog-original-price')
      original.append(node('span', 'catalog-sr-only', 'Harga sebelum diskon '), document.createTextNode(view.originalPrice))
      prices.append(original)
    }
    const button = link('catalog-course-button')
    button.textContent = view.isFree ? 'Lihat Course' : 'Order'
    body.append(category, title, badges, prices, button)
    card.append(cover, body)
    return card
  }))
}

window.tramaverseRenderCourseCards = renderCourseCards
window.dispatchEvent(new Event('tramaverse:card-renderer-ready'))
