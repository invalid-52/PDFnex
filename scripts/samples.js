import { PDFDocument, StandardFonts, rgb } from 'pdf-lib'
import { writeFile } from 'node:fs/promises'
const black = rgb(0.08, 0.08, 0.08)
const paper = rgb(0.97, 0.96, 0.94)
const formats = [
  ['Forma', rgb(1, 0.32, 0.12), 'Shape and space', 'What makes a curve feel like it is moving?'],
  ['Linea', rgb(0.76, 0.68, 1), 'Line and rhythm', 'A small change in spacing gives a pattern a pulse.'],
  ['Studio', rgb(0.58, 0.83, 0.69), 'Color and scale', 'A circle grows until it becomes a landscape.'],
]
const single = await PDFDocument.create()
for (const [i, [title, color, topic, question]] of formats.entries()) {
  const doc = await PDFDocument.create()
  const bold = await doc.embedFont(StandardFonts.HelveticaBold)
  const normal = await doc.embedFont(StandardFonts.Helvetica)
  doc.setTitle(title)
  for (let j = 0; j < 2; j++) {
    const page = doc.addPage([480, 660])
    const text = (t, x, y, size, font = normal) => page.drawText(t, { x, y, size, font, color: black })
    const rect = (x, y, width, height, fill) => page.drawRectangle({ x, y, width, height, color: fill })
    rect(0, 0, 480, 660, j ? paper : color)
    text('PDFnex    /    Design studies', 24, 625, 11, bold)
    text('0' + (i + 1) + '    /    0' + (j + 1), 413, 625, 10)
    rect(24, 608, 432, 1.5, black)
    if (!j) {
      text(title, 18, 493, i === 2 ? 132 : 138, bold)
      text(topic, 24, 458, 15)
      for (let k = 0; k < 18; k++) {
        if (i === 0)
          page.drawEllipse({
            x: 240 + 3 * k,
            y: 241 + 4 * k,
            xScale: 211 - k * 10,
            yScale: 175 - 9 * k,
            borderColor: black,
            borderWidth: 4.8,
          })
        if (i === 1)
          rect(25 + k * 24, 107 + 24 * Math.sin(k * 0.3), 13, 247 + 52 * Math.sin(k * 0.4), black)
        if (i === 2)
          page.drawCircle({
            x: 240 + 3 * k,
            y: 246 - k * 4,
            size: 182 - 10 * k,
            color: k % 2 === 0 ? black : color,
          })
      }
    } else {
      text(topic, 21, 540, 43, bold)
      text(question, 24, 500, 17)
      rect(24, 111, 432, 339, color)
      for (let k = 0; k < 7; k++)
        page.drawCircle({
          x: 100 + 45 * k,
          y: 252 + 85 * Math.sin(k + i * 2),
          size: 20 + 8 * k,
          borderWidth: 4,
          borderColor: black,
        })
      text('Field notes    /    ' + title, 24, 75, 14, bold)
    }
    rect(24, 45, 432, 1, black)
    text('RHLIVERSE', 24, 21, 10, bold)
    text('Design archive', 384, 21, 10)
  }
  for (const p of await single.copyPages(doc, [0, 1])) single.addPage(p)
  await writeFile('public/samples/' + title + '.pdf', await doc.save())
}
await writeFile('public/samples/Collection.pdf', await single.save())
