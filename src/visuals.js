const icons = {
  terminal: 'M4 5l7 7-7 7M13 19h7',
  book: 'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14',
  keyboard: 'M4 5h16q2 0 2 2v10q0 2-2 2H4q-2 0-2-2V7q0-2 2-2M6 9h.1M10 9h.1M14 9h.1M18 9h.1M6 12h.1M10 12h.1M14 12h.1M18 12h.1M8 15.5h8',
  folder: 'M2 6a2 2 0 0 1 2-2h5l3 3h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2ZM2 10h20',
  file: 'M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8ZM14 2v6h6M8 12h8M8 16h6',
  server: 'M3 4h18v6H3zM3 14h18v6H3zM7 7h.1M7 17h.1',
  lock: 'M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3M12 14v3',
  activity: 'M2 12h5l3-9 4 18 3-9h5',
  disk: 'M2 13l3-9h14l3 9v7H2zM2 13h20M6 16.5h.1M10 16.5h.1',
  deploy: 'M12 16V3M6 9l6-6 6 6M4 15v5h16v-5',
  layers: 'M2 7l10-5 10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5',
  box: 'M3 7l9-5 9 5v10l-9 5-9-5zM3 7l9 5 9-5M12 12v10M7.5 4.5l9 5',
  network: 'M9 2h6v6H9zM2 16h6v6H2zM16 16h6v6h-6zM12 8v4M5 16v-4h14v4',
  proxy: 'M3 7h18l-4-4M21 17H3l4 4',
  cache: 'M4 10a8 8 0 1 1 1 7M4 4v6h6M12 8v5l3 2',
  dns: 'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M2 12h20M12 2C6 8 6 16 12 22C18 16 18 8 12 2',
  stats: 'M3 3v18h18M8 17v-6M13 17V5M18 17V9',
  route: 'M3 4h8v6H3zM13 14h8v6h-8zM11 7h6v4M13 17H7v-4',
  wall: 'M2 4h20v16H2zM2 9h20M2 15h20M8 4v5M16 4v5M12 9v6M8 15v5M16 15v5',
  rules: 'M3 5h2M3 12h2M3 19h2M9 5h12M9 12h12M9 19h12',
  cloud: 'M7 19a5 5 0 1 1 0-10 6 6 0 0 1 12 1 4.5 4.5 0 0 1-1 9z',
  cpu: 'M5 5h14v14H5zM9 9h6v6H9zM9 2v3M15 2v3M9 19v3M15 19v3M2 9h3M2 15h3M19 9h3M19 15h3',
  memory: 'M2 5h20v13H2zM6 9h4v5H6zM14 9h4v5h-4zM6 18v2M10 18v2M14 18v2M18 18v2',
  timing: 'M3 18a10 10 0 1 1 18 0M12 15l5-6M4 12h2M12 5v2M18 12h2M10 18h4',
  tls: 'M12 2l9 4v6c0 5-5 8-9 10-4-2-9-5-9-10V6zM8 12l3 3 5-6',
  gzip: 'M3 4l6 6M9 4v6H3M21 20l-6-6M15 20v-6h6M3 20l6-6M3 14h6v6M21 4l-6 6M15 4v6h6',
  clock: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 7v5l3 2',
  tasks: 'M4 6l2 2 3-4M4 13l2 2 3-4M4 20l2 2 3-4M13 6h7M13 13h7M13 20h7',
  reset: 'M3 4v6h6M3 10a9 9 0 1 1 2 8',
  eraser: 'M11 20H7l-5-5L14 3l7 7-10 10h10M7 10l7 7',
  expand: 'M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5',
  shrink: 'M9 4v5H4M15 4v5h5M20 15h-5v5M4 15h5v5',
  close: 'M6 6l12 12M18 6 6 18',
  check: 'M5 12l4 4L19 6',
  bulb: 'M9 17c0-4-4-4-4-9a7 7 0 1 1 14 0c0 5-4 5-4 9ZM10 21h4',
  down: 'M6 9l6 6 6-6',
  arrow: 'M4 12h16m-6-6 6 6-6 6'
}

export function icon(name) {
  return '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="' + icons[name] + '"/></svg>'
}

// 低分辨率画布上按整数像素绘制，放大时保留像素边缘。
export function drawArt(symbol) {
  const logMode = symbol === 'file'
  const c = document.querySelector('#art').getContext('2d')
  c.clearRect(0, 0, 144, 60)
  const ink = '#23303a', mint = '#57eca5', white = '#fafdfb'
  function box(x,y,w,h,color) {
    c.fillStyle = color
    c.fillRect(x,y,w,h)
  }
  function frame(x,y,w,h,color) {
    box(x+1,y,w-2,h,ink)
    box(x,y+1,w,h-2,ink)
    box(x+1,y+1,w-2,h-2,color)
  }
  for (const [x,y,color] of [[19,24,'#75bca1'],[42,9,'#ffb642'],[108,15,'#60b992'],[128,31,'#ffbc53']]) {
    box(x-2,y,5,1,color)
    box(x,y-2,1,5,color)
  }
  box(16,51,114,2,'#dce6e3')
  box(28,53,86,1,'#e4ebe9')
  frame(51,10,48,40,'#798590')
  frame(48,8,48,40,'#b4c3cd')
  box(50,9,44,1,white)
  box(49,10,1,35,white)
  frame(52,12,40,29,'#182430')
  box(54,14,36,1,'#39444f')
  for (let i=0;i<5;i++) {
    box(59+i,20+i,3,2,mint)
    box(59+i,28-i,3,2,mint)
  }
  box(68,28,10,2,mint)
  if (symbol === 'wall' || symbol === 'rules') {
    box(56,17,30,19,'#182430')
    for (let i=0; i<3; i++) {
      const y = 19 + i*5
      if (symbol === 'wall') {
        for (let j=0; j<3; j++) box(59+j*8+i%2*3,y,7,4,i===1 ? '#ffcf53' : mint)
      } else {
        box(60,y,3,3,i===0 ? '#ffcf53' : mint)
        box(66,y,17,3,mint)
      }
    }
  } else if (symbol === 'cpu' || symbol === 'memory') {
    box(56,17,30,19,'#182430')
    if (symbol === 'cpu') {
      for (let i=0;i<4;i++) {
        box(65+i*4,17,2,18,mint)
        box(61,19+i*4,22,2,mint)
      }
      frame(64,18,16,16,mint)
      frame(68,22,8,8,'#ffcf53')
    } else {
      for (let i=0;i<2;i++) {
        frame(58,18+i*9,28,8,mint)
        for (let j=0;j<4;j++) box(61+j*6,20+i*9,4,4,j===3 ? '#ffcf53' : ink)
      }
    }
  } else if (symbol === 'stats' || symbol === 'timing') {
    box(56,17,30,19,'#182430')
    if (symbol === 'stats') {
      for (const [i,h] of [6,12,8,16].entries()) box(60+6*i,34-h,4,h,i===3 ? '#ffcf53' : mint)
    } else {
      for (let i=0;i<7;i++) {
        box(60+i*3,19,2,2,mint)
        box(62+i*3,25,2,2,i===5 ? '#ffcf53' : mint)
      }
      box(60,31,10,2,mint)
      box(72,31,12,2,'#ffcf53')
    }
  } else if (symbol === 'dns' || symbol === 'tls') {
    box(56,17,30,19,'#182430')
    if (symbol === 'dns') {
      for (const y of [18,25,32]) box(62,y,20,2,mint)
      for (const x of [61,67,75,81]) box(x,20,2,12,mint)
      box(70,24,4,4,'#ffcf53')
    } else {
      box(64,18,16,12,mint)
      for (let i=0;i<5;i++) box(65+i,30+i,14-2*i,1,mint)
      for (let i=0;i<4;i++) box(67+i,24+i,2,2,ink)
      for (let i=0;i<7;i++) box(70+i,27-i,2,2,ink)
    }
  } else if (symbol === 'cache' || symbol === 'gzip') {
    box(56,17,30,19,'#182430')
    if (symbol === 'cache') {
      frame(63,17,18,18,mint)
      box(65,19,14,14,ink)
      box(71,20,2,7,white)
      box(71,26,6,2,'#ffcf53')
    } else {
      for (let i=0;i<4;i++) {
        box(59+3*i,19+4*i,26-6*i,2,i===3 ? '#ffcf53' : mint)
      }
    }
  } else if (['network', 'proxy', 'route', 'cloud'].includes(symbol)) {
    box(56,17,30,19,'#182430')
    if (symbol === 'network' || symbol === 'cloud') {
      box(71,22,2,5,white)
      box(63,26,18,2,white)
      box(68,18,8,5,'#ffcf53')
      for (const x of [60,76]) box(x,28,8,6,mint)
    } else {
      box(60,22,24,2,mint)
      box(60,29,24,2,'#ffcf53')
      for (let i=0;i<5;i++) {
        box(82-i,22-i,2,2,mint)
        box(60+i,29+i,2,2,'#ffcf53')
      }
    }
  } else if (symbol === 'layers' || symbol === 'box') {
    box(56,17,30,19,'#182430')
    for (let i=0;i<3;i++) {
      const x = symbol === 'layers' ? 61 : 61 + 8*i
      const y = symbol === 'layers' ? 19 + 5*i : 20
      box(x,y,symbol === 'layers' ? 22 : 6,symbol === 'layers' ? 3 : 13,i === 0 ? '#ffcf53' : mint)
    }
  } else if (symbol === 'deploy') {
    box(56,17,30,19,'#182430')
    for (let i=0;i<6;i++) {
      box(71-i,18+i,2,2,mint)
      box(71+i,18+i,2,2,mint)
    }
    box(71,20,2,10,mint)
    box(63,32,18,2,'#ffcf53')
  } else if (symbol === 'activity' || symbol === 'disk') {
    box(56,17,30,19,'#182430')
    if (symbol === 'activity') {
      const heights = [4,4,4,7,14,8,2,6,10,4,4,4]
      heights.forEach((h,i) => box(60+i*2,34-h,1,h,mint))
    } else {
      box(61,21,22,12,mint)
      box(63,23,18,8,ink)
      box(65,25,12,4,'#ffcf53')
    }
  } else if (symbol === 'server' || symbol === 'lock') {
    box(56,17,30,19,'#182430')
    if (symbol === 'server') {
      for (const y of [19,27]) {
        box(61,y,22,6,mint)
        box(63,y+2,2,2,ink)
        box(76,y+2,5,2,ink)
      }
    } else {
      box(67,18,10,8,mint)
      box(69,20,6,6,ink)
      box(64,24,16,10,'#ffcf53')
      box(71,27,2,4,ink)
    }
  }
  box(84,43,5,2,ink)
  box(85,43,3,1,mint)
  box(58,43,12,1,'#71828f')
  frame(24,30,13,18,'#f8ad44')
  frame(26,33,26,17,'#ffb637')
  box(26,31,9,6,'#ffbc43')
  frame(30,logMode ? 22 : 28,19,17,white)
  for (let i=0;i<(logMode ? 4 : 2);i++) box(33, (logMode ? 25 : 31)+i*3,12,1,'#9eaeb5')
  frame(25,36,31,16,'#ffcf53')
  box(27,37,27,1,'#fff3ae')
  box(26,49,29,2,'#ef9c37')
  box(29,40,7,2,'#ffe996')
  box(110,26,2,16,ink)
  for (const [x,y,d] of [[111,27,1],[110,33,-1],[111,36,1]]) {
    for (let i=0;i<6;i++) {
      const h = [4,6,7,7,6,5][i]
      box(x+d*i,y-i-h+3,2,h,ink)
    }
    for (let i=1;i<5;i++) box(x+d*i,y-i-2,2,4,i<3 ? '#22af72' : '#78e298')
  }
  frame(104,41,14,11,'#ec8958')
  frame(103,40,16,4,'#ffb475')
  box(106,44,2,6,'#fdb47c')
}
