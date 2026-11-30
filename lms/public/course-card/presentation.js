export const iconBase = '/assets/lms/course-card/'

export function coursePresentation(course) {
  const sellingPrice = Number(course.course_price) || 0
  const isFree = !Number(course.paid_course) || sellingPrice <= 0
  const hasDiscount = !isFree && Number(course.original_price) > sellingPrice
  const currency = course.currency || 'IDR'
  const amount = course.amount == null ? sellingPrice : Number(course.amount)
  const money = value => {
    const text = new Intl.NumberFormat('id-ID', { style:'currency', currency, maximumFractionDigits:0 }).format(value)
    return currency === 'IDR' ? text.replace(/\s/g, '') : text
  }
  return {
    isFree,
    hasDiscount,
    price: isFree ? 'Gratis' : money(amount),
    originalPrice: hasDiscount ? money(Number(course.original_price) * amount / sellingPrice) : '',
    badges: [
      { icon:'layers0.svg', text:`${course.chapter_count ?? 0} Modul` },
      { icon:'list0.svg', text:`${course.lesson_count ?? course.lessons ?? 0} Lesson` },
      { icon:'lab0.svg', text:`${course.practice_count ?? 0} Lab Practice` },
      { icon:'quiz0.svg', text:`${course.quiz_count ?? 0} Quiz` },
    ],
  }
}
