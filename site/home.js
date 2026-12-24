const dialog = document.querySelector('dialog')
document.querySelector('#about').addEventListener('click', () => dialog.showModal())
dialog.addEventListener('click', e => {
  if (e.target !== dialog) return
  const {left, top, right, bottom} = dialog.getBoundingClientRect()
  if (e.clientX < left || e.clientX > right || e.clientY < top || e.clientY > bottom) dialog.close()
})

// Fixed seed keeps the night sky and engraved contours identical on every visit.
let seed = 127
function random() {
  seed = (seed * 16807) % 2147483647
  return seed / 2147483647
}

function draw(parent, tag, attrs) {
  const shape = document.createElementNS('http://www.w3.org/2000/svg', tag)
  for (const [k,v] of Object.entries(attrs)) shape.setAttribute(k, v)
  parent.append(shape)
  return shape
}

const sky = document.querySelector('#sky')
for (let i = 0; i < 245; i++) {
  draw(sky, 'circle', { cx: random()*840, cy: random()*410, r: 0.3+random()*1.1,
    fill: '#e1ffbf', opacity: .14+random()*.7 })
}
for (const [x,y,size] of [[255,121,5],[648,92,3],[711,255,5],[212,310,3]]) {
  draw(sky, 'path', {d:'M0 -1L.14 -.14 1 0 .14 .14 0 1 -.14 .14 -1 0 -.14 -.14Z',
    fill:'#edffd2',transform:`translate(${x} ${y}) scale(${size})`})
}
for (const r of [197,245]) {
  draw(sky,'circle',{cx:472,cy:295,r,fill:'none',stroke:'#cfff94','stroke-width':.75,
    opacity:.32,'stroke-dasharray':r===197?'1 5':'none'})
}
draw(sky,'circle',{cx:276,cy:148,r:4.4,fill:'#c8ed98'})
const bands = document.querySelector('#bands')
for (let i=0; i<52; i++) {
  draw(bands,'path',{d:`M290 ${205+i*5}h365`,stroke:'#263825','stroke-width':.25+i*.06,opacity:.35})
}

const ridges = document.querySelector('#ridges')
// Each row is a polyline at the crest of a mountain range, back to front.
function ridge(points, fill, ink, density, roughness) {
  const line = []
  for (let i=1; i<points.length; i++) {
    const [x0,y0]=points[i-1], [x1,y1]=points[i]
    for (let x=x0; x<x1; x+=3) {
      const t=(x-x0)/(x1-x0)
      const y=y0+(y1-y0)*t+roughness*(random()-.5+.5*Math.sin(x/6)+.28*Math.cos(x/3))
      line.push([x,y])
    }
  }
  const path = depth => 'M'+line.map(([x,y])=>{
    const d = depth*(1+depth*.009)
    const v = y + d*(1+.17*Math.sin(x/48+depth*.013)+.12*Math.cos(x/23))
    return x+','+v.toFixed(1)
  }).join(' ')
  draw(ridges,'path',{d:path(0)+' L842 720H0Z',fill})
  for (let i=0; i<density; i++) {
    draw(ridges,'path',{d:path(i*3),stroke:ink,'stroke-width':i===0?1.5:.85,
      fill:'none',opacity:i===0?.85:(.59*(1-i/density)).toFixed(2)})
  }
}
ridge([[0,410],[171,322],[221,347],[312,287],[355,316],[396,301],[481,368],[573,324],[638,279],[684,324],[761,270],[844,321]],
  '#547756','#b6dd8d',30,8)
ridge([[0,315],[160,368],[245,334],[325,382],[355,362],[421,390],[475,410],[530,380],[586,366],[685,298],[722,310],[844,258]],
  '#2c5140','#8fc176',32,7)
ridge([[0,321],[152,340],[213,385],[269,367],[356,415],[442,445],[505,429],[631,368],[710,349],[844,284]],
  '#183829','#85b877',37,5)
ridge([[0,422],[157,458],[204,415],[250,421],[337,466],[369,490],[429,464],[515,448],[588,402],[626,407],[770,335],[844,349]],
  '#10261d','#78a974',36,4)
ridge([[0,395],[156,401],[245,472],[297,486],[373,479],[471,417],[510,413],[555,424],[571,439],[574,444],[590,475],[676,505],[768,493],[844,514]],
  '#0b110f','#afe488',44,3)
