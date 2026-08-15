/**
 * AURA CAPITAL GROUP - ULTRA-PREMIUM FINANCIAL CHART & LIQUIDITY ENGINE
 * 60 FPS HTML5 Canvas with Dual Modes: Bézier Market Depth & Live Spline Flow
 */

(function() {
  'use strict';

  const INSTRUMENTS = {
    'EURUSD': { 
      name: 'EUR / USD', 
      basePrice: 1.08420, 
      step: 0.00005, 
      decimals: 5, 
      spreadBps: 0.2, 
      high24h: '1.08920', 
      low24h: '1.08150', 
      vol24h: '$4.82B' 
    },
    'SPX': { 
      name: 'S&P 500 E-mini', 
      basePrice: 5842.50, 
      step: 0.25, 
      decimals: 2, 
      spreadBps: 0.4, 
      high24h: '5868.25', 
      low24h: '5820.00', 
      vol24h: '$18.40B' 
    },
    'US10Y': { 
      name: 'US 10Y Treasury', 
      basePrice: 99.437, 
      step: 0.031, 
      decimals: 3, 
      spreadBps: 0.3, 
      high24h: '99.820', 
      low24h: '99.110', 
      vol24h: '$32.10B' 
    },
    'BTC': { 
      name: 'BTC Institutional DMA', 
      basePrice: 64250.00, 
      step: 0.50, 
      decimals: 2, 
      spreadBps: 0.8, 
      high24h: '65420.00', 
      low24h: '63180.00', 
      vol24h: '$9.65B' 
    }
  };

  let activeInstrument = 'EURUSD';
  let chartMode = 'depth'; // 'depth' or 'price'
  let bids = [];
  let asks = [];
  let currentMidPrice = INSTRUMENTS['EURUSD'].basePrice;
  let mouseX = -1;
  let mouseY = -1;
  let pulseAngle = 0;
  let animFrameId = null;

  // Price history for Live Spline Flow mode
  let priceHistory = [];
  const MAX_HISTORY = 70;

  function initOrderBook() {
    generateInitialBook();
    generateInitialPriceHistory();
    setupCanvas();
    renderDOMTables();
    startSimulationLoop();
    startTradeTapeStream();
    bindInstrumentSelector();
    bindChartModeToggle();
    setupCanvasInteractivity();
    startRenderLoop();
  }

  function generateInitialBook() {
    const config = INSTRUMENTS[activeInstrument];
    currentMidPrice = config.basePrice;
    const spread = (currentMidPrice * (config.spreadBps / 10000));
    
    bids = [];
    asks = [];

    const topBid = currentMidPrice - (spread / 2);
    const topAsk = currentMidPrice + (spread / 2);

    let cumBidSize = 0;
    for (let i = 0; i < 9; i++) {
      const price = topBid - (i * config.step);
      const size = Math.floor(Math.random() * 45 + 25) * 1000;
      cumBidSize += size;
      bids.push({ price, size, total: cumBidSize });
    }

    let cumAskSize = 0;
    for (let i = 0; i < 9; i++) {
      const price = topAsk + (i * config.step);
      const size = Math.floor(Math.random() * 45 + 25) * 1000;
      cumAskSize += size;
      asks.push({ price, size, total: cumAskSize });
    }
  }

  function generateInitialPriceHistory() {
    const config = INSTRUMENTS[activeInstrument];
    priceHistory = [];
    let p = config.basePrice;
    for (let i = 0; i < MAX_HISTORY; i++) {
      p += (Math.random() - 0.495) * (config.step * 1.2);
      const vol = Math.floor(Math.random() * 80 + 20) * 1000;
      const isUp = Math.random() > 0.48;
      priceHistory.push({ price: p, volume: vol, isUp });
    }
    currentMidPrice = p;
  }

  function setupCanvas() {
    const canvas = document.getElementById('depthCanvas');
    if (!canvas) return;

    function resize() {
      const rect = canvas.getBoundingClientRect();
      const dpr = window.devicePixelRatio || 1;
      canvas.width = rect.width * dpr;
      canvas.height = rect.height * dpr;
    }

    window.addEventListener('resize', resize);
    resize();
  }

  function startRenderLoop() {
    function frame() {
      pulseAngle += 0.04;
      if (pulseAngle > Math.PI * 2) pulseAngle = 0;

      if (chartMode === 'depth') {
        drawDepthChart();
      } else {
        drawPriceSplineChart();
      }
      animFrameId = requestAnimationFrame(frame);
    }
    frame();
  }

  /* --------------------------------------------------------------------------
     A. Mode 1: High-Precision Bézier Liquidity Depth
     -------------------------------------------------------------------------- */
  function drawDepthChart() {
    const canvas = document.getElementById('depthCanvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const width = canvas.width;
    const height = canvas.height;
    const config = INSTRUMENTS[activeInstrument];

    ctx.clearRect(0, 0, width, height);
    if (bids.length === 0 || asks.length === 0) return;

    const maxTotal = Math.max(bids[bids.length - 1].total, asks[asks.length - 1].total) * 1.12;
    const midX = width / 2;
    const bottomAxisH = 26;
    const chartHeight = height - bottomAxisH;

    // 1. Subtle horizontal grid lines with volume markers
    ctx.strokeStyle = 'rgba(18, 19, 20, 0.05)';
    ctx.lineWidth = 1;
    ctx.fillStyle = 'rgba(18, 19, 20, 0.35)';
    ctx.font = '10px "JetBrains Mono", monospace';
    ctx.textAlign = 'right';

    for (let i = 1; i <= 3; i++) {
      const y = chartHeight * (1 - i * 0.25);
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();

      const volLabel = '$' + ((maxTotal * (i * 0.25)) / 1000000).toFixed(1) + 'M';
      ctx.fillText(volLabel, width - 8, y - 4);
    }

    // 2. BID SIDE (Green / Emerald Bézier Curve)
    const bidPoints = [];
    for (let i = bids.length - 1; i >= 0; i--) {
      const x = (1 - (i / (bids.length - 1))) * midX;
      const y = chartHeight - (bids[i].total / maxTotal) * chartHeight * 0.90;
      bidPoints.push({ x, y });
    }
    bidPoints.push({ x: midX, y: chartHeight - (bids[0].total / maxTotal) * chartHeight * 0.90 });

    ctx.beginPath();
    ctx.moveTo(0, chartHeight);
    ctx.lineTo(bidPoints[0].x, bidPoints[0].y);
    for (let i = 0; i < bidPoints.length - 1; i++) {
      const xc = (bidPoints[i].x + bidPoints[i + 1].x) / 2;
      const yc = (bidPoints[i].y + bidPoints[i + 1].y) / 2;
      ctx.quadraticCurveTo(bidPoints[i].x, bidPoints[i].y, xc, yc);
    }
    ctx.lineTo(midX, bidPoints[bidPoints.length - 1].y);
    ctx.lineTo(midX, chartHeight);
    ctx.closePath();

    const bidGradient = ctx.createLinearGradient(0, 0, 0, chartHeight);
    bidGradient.addColorStop(0, 'rgba(16, 185, 129, 0.28)');
    bidGradient.addColorStop(0.5, 'rgba(16, 185, 129, 0.10)');
    bidGradient.addColorStop(1, 'rgba(16, 185, 129, 0.01)');
    ctx.fillStyle = bidGradient;
    ctx.fill();

    // Bid Top Border Stroke
    ctx.beginPath();
    ctx.moveTo(bidPoints[0].x, bidPoints[0].y);
    for (let i = 0; i < bidPoints.length - 1; i++) {
      const xc = (bidPoints[i].x + bidPoints[i + 1].x) / 2;
      const yc = (bidPoints[i].y + bidPoints[i + 1].y) / 2;
      ctx.quadraticCurveTo(bidPoints[i].x, bidPoints[i].y, xc, yc);
    }
    ctx.lineTo(midX, bidPoints[bidPoints.length - 1].y);
    ctx.strokeStyle = '#10B981';
    ctx.lineWidth = 2.2;
    ctx.stroke();

    // 3. ASK SIDE (Rose / Red Bézier Curve)
    const askPoints = [{ x: midX, y: chartHeight - (asks[0].total / maxTotal) * chartHeight * 0.90 }];
    for (let i = 0; i < asks.length; i++) {
      const x = midX + (i / (asks.length - 1)) * (width - midX);
      const y = chartHeight - (asks[i].total / maxTotal) * chartHeight * 0.90;
      askPoints.push({ x, y });
    }

    ctx.beginPath();
    ctx.moveTo(midX, chartHeight);
    ctx.lineTo(askPoints[0].x, askPoints[0].y);
    for (let i = 0; i < askPoints.length - 1; i++) {
      const xc = (askPoints[i].x + askPoints[i + 1].x) / 2;
      const yc = (askPoints[i].y + askPoints[i + 1].y) / 2;
      ctx.quadraticCurveTo(askPoints[i].x, askPoints[i].y, xc, yc);
    }
    ctx.lineTo(width, askPoints[askPoints.length - 1].y);
    ctx.lineTo(width, chartHeight);
    ctx.lineTo(midX, chartHeight);
    ctx.closePath();

    const askGradient = ctx.createLinearGradient(0, 0, 0, chartHeight);
    askGradient.addColorStop(0, 'rgba(244, 63, 94, 0.26)');
    askGradient.addColorStop(0.5, 'rgba(244, 63, 94, 0.09)');
    askGradient.addColorStop(1, 'rgba(244, 63, 94, 0.01)');
    ctx.fillStyle = askGradient;
    ctx.fill();

    // Ask Top Border Stroke
    ctx.beginPath();
    ctx.moveTo(askPoints[0].x, askPoints[0].y);
    for (let i = 0; i < askPoints.length - 1; i++) {
      const xc = (askPoints[i].x + askPoints[i + 1].x) / 2;
      const yc = (askPoints[i].y + askPoints[i + 1].y) / 2;
      ctx.quadraticCurveTo(askPoints[i].x, askPoints[i].y, xc, yc);
    }
    ctx.lineTo(width, askPoints[askPoints.length - 1].y);
    ctx.strokeStyle = '#F43F5E';
    ctx.lineWidth = 2.2;
    ctx.stroke();

    // 4. Center Midpoint Axis & Pulsing Beacon
    ctx.beginPath();
    ctx.strokeStyle = 'rgba(18, 19, 20, 0.22)';
    ctx.setLineDash([3, 3]);
    ctx.moveTo(midX, 0);
    ctx.lineTo(midX, chartHeight);
    ctx.stroke();
    ctx.setLineDash([]);

    const midY = chartHeight - (bids[0].total / maxTotal) * chartHeight * 0.90;
    const pulseR = 4 + Math.sin(pulseAngle) * 3;

    // Outer ripple
    ctx.beginPath();
    ctx.arc(midX, midY, pulseR * 2.2, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(18, 19, 20, 0.06)';
    ctx.fill();

    // Inner point
    ctx.beginPath();
    ctx.arc(midX, midY, 4, 0, Math.PI * 2);
    ctx.fillStyle = '#121314';
    ctx.fill();

    // 5. Interactive Cursor Crosshair & Dot
    if (mouseX >= 0 && mouseY >= 0 && mouseY <= chartHeight) {
      ctx.beginPath();
      ctx.strokeStyle = 'rgba(18, 19, 20, 0.45)';
      ctx.setLineDash([3, 3]);
      ctx.moveTo(mouseX, 0);
      ctx.lineTo(mouseX, chartHeight);
      ctx.moveTo(0, mouseY);
      ctx.lineTo(width, mouseY);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.beginPath();
      ctx.arc(mouseX, mouseY, 4.5, 0, Math.PI * 2);
      ctx.fillStyle = '#121314';
      ctx.fill();
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }

    // 6. Horizontal Baseline Price Markings
    ctx.fillStyle = '#787B80';
    ctx.font = '10px "JetBrains Mono", monospace';
    ctx.textAlign = 'left';
    ctx.fillText((currentMidPrice - (8 * config.step)).toFixed(config.decimals), 8, height - 8);
    ctx.textAlign = 'center';
    ctx.fillText(`MID ${currentMidPrice.toFixed(config.decimals)}`, midX, height - 8);
    ctx.textAlign = 'right';
    ctx.fillText((currentMidPrice + (8 * config.step)).toFixed(config.decimals), width - 8, height - 8);
  }

  /* --------------------------------------------------------------------------
     B. Mode 2: Live High-Frequency Price Spline & Volume Wave
     -------------------------------------------------------------------------- */
  function drawPriceSplineChart() {
    const canvas = document.getElementById('depthCanvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const width = canvas.width;
    const height = canvas.height;
    const config = INSTRUMENTS[activeInstrument];

    ctx.clearRect(0, 0, width, height);
    if (priceHistory.length < 2) return;

    const prices = priceHistory.map(d => d.price);
    const minP = Math.min(...prices);
    const maxP = Math.max(...prices);
    const range = (maxP - minP) || (config.step * 4);
    const pMin = minP - range * 0.15;
    const pMax = maxP + range * 0.15;
    const pRange = pMax - pMin;

    const volumeH = 50;
    const chartHeight = height - volumeH - 24;

    // 1. Horizontal Price Grid Lines
    ctx.strokeStyle = 'rgba(18, 19, 20, 0.05)';
    ctx.lineWidth = 1;
    ctx.fillStyle = 'rgba(18, 19, 20, 0.35)';
    ctx.font = '10px "JetBrains Mono", monospace';
    ctx.textAlign = 'right';

    for (let i = 0; i <= 3; i++) {
      const y = chartHeight * (i / 3);
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();

      const priceVal = pMax - (pRange * (i / 3));
      ctx.fillText(priceVal.toFixed(config.decimals), width - 8, y + 10);
    }

    // 2. Volume Histogram Bars at Bottom
    const maxVol = Math.max(...priceHistory.map(d => d.volume)) * 1.2;
    const barWidth = (width / priceHistory.length) * 0.7;

    for (let i = 0; i < priceHistory.length; i++) {
      const x = (i / (priceHistory.length - 1)) * (width - 60);
      const v = priceHistory[i].volume;
      const bHeight = (v / maxVol) * volumeH;
      const y = height - 24 - bHeight;

      ctx.fillStyle = priceHistory[i].isUp ? 'rgba(16, 185, 129, 0.35)' : 'rgba(244, 63, 94, 0.35)';
      ctx.fillRect(x, y, barWidth, bHeight);
    }

    // 3. Price Spline Path
    const points = [];
    for (let i = 0; i < priceHistory.length; i++) {
      const x = (i / (priceHistory.length - 1)) * (width - 60);
      const y = chartHeight * (1 - (priceHistory[i].price - pMin) / pRange);
      points.push({ x, y });
    }

    // Gradient Area Fill Under Spline
    ctx.beginPath();
    ctx.moveTo(points[0].x, chartHeight);
    ctx.lineTo(points[0].x, points[0].y);
    for (let i = 0; i < points.length - 1; i++) {
      const xc = (points[i].x + points[i + 1].x) / 2;
      const yc = (points[i].y + points[i + 1].y) / 2;
      ctx.quadraticCurveTo(points[i].x, points[i].y, xc, yc);
    }
    ctx.lineTo(points[points.length - 1].x, points[points.length - 1].y);
    ctx.lineTo(points[points.length - 1].x, chartHeight);
    ctx.closePath();

    const priceGradient = ctx.createLinearGradient(0, 0, 0, chartHeight);
    priceGradient.addColorStop(0, 'rgba(16, 185, 129, 0.22)');
    priceGradient.addColorStop(0.7, 'rgba(16, 185, 129, 0.04)');
    priceGradient.addColorStop(1, 'rgba(16, 185, 129, 0.0)');
    ctx.fillStyle = priceGradient;
    ctx.fill();

    // Spline Stroke
    ctx.beginPath();
    ctx.moveTo(points[0].x, points[0].y);
    for (let i = 0; i < points.length - 1; i++) {
      const xc = (points[i].x + points[i + 1].x) / 2;
      const yc = (points[i].y + points[i + 1].y) / 2;
      ctx.quadraticCurveTo(points[i].x, points[i].y, xc, yc);
    }
    ctx.lineTo(points[points.length - 1].x, points[points.length - 1].y);
    ctx.strokeStyle = '#10B981';
    ctx.lineWidth = 2.4;
    ctx.stroke();

    // 4. Live Tick Pulse at Last Point
    const lastP = points[points.length - 1];
    const pulseR = 4 + Math.sin(pulseAngle) * 3;

    ctx.beginPath();
    ctx.arc(lastP.x, lastP.y, pulseR * 2, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(16, 185, 129, 0.15)';
    ctx.fill();

    ctx.beginPath();
    ctx.arc(lastP.x, lastP.y, 4, 0, Math.PI * 2);
    ctx.fillStyle = '#10B981';
    ctx.fill();

    // Right-aligned Price Tag
    ctx.fillStyle = '#121314';
    ctx.fillRect(width - 56, lastP.y - 10, 54, 20);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '10px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText(currentMidPrice.toFixed(config.decimals), width - 29, lastP.y + 4);

    // 5. Interactive Cursor
    if (mouseX >= 0 && mouseY >= 0 && mouseY <= chartHeight) {
      ctx.beginPath();
      ctx.strokeStyle = 'rgba(18, 19, 20, 0.45)';
      ctx.setLineDash([3, 3]);
      ctx.moveTo(mouseX, 0);
      ctx.lineTo(mouseX, height - 24);
      ctx.moveTo(0, mouseY);
      ctx.lineTo(width - 60, mouseY);
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }

  function setupCanvasInteractivity() {
    const canvas = document.getElementById('depthCanvas');
    const tooltip = document.getElementById('chartTooltip');
    if (!canvas) return;

    canvas.addEventListener('mousemove', (e) => {
      const rect = canvas.getBoundingClientRect();
      const dpr = window.devicePixelRatio || 1;
      mouseX = (e.clientX - rect.left) * dpr;
      mouseY = (e.clientY - rect.top) * dpr;

      if (tooltip) {
        const config = INSTRUMENTS[activeInstrument];
        const midX = canvas.width / 2;

        if (chartMode === 'depth') {
          let hoverPrice = currentMidPrice;
          let hoverSide = 'Midpoint Equilibrium';
          if (mouseX < midX) {
            const ratio = (midX - mouseX) / midX;
            hoverPrice = currentMidPrice - (ratio * 8 * config.step);
            hoverSide = 'Bid Depth';
          } else {
            const ratio = (mouseX - midX) / midX;
            hoverPrice = currentMidPrice + (ratio * 8 * config.step);
            hoverSide = 'Ask Depth';
          }
          tooltip.style.display = 'block';
          tooltip.style.left = `${e.clientX - rect.left}px`;
          tooltip.style.top = `${e.clientY - rect.top}px`;
          tooltip.innerHTML = `<strong>${hoverPrice.toFixed(config.decimals)}</strong> &bull; ${hoverSide}`;
        } else {
          const idx = Math.floor((mouseX / (canvas.width - 60)) * priceHistory.length);
          if (idx >= 0 && idx < priceHistory.length) {
            const p = priceHistory[idx];
            tooltip.style.display = 'block';
            tooltip.style.left = `${e.clientX - rect.left}px`;
            tooltip.style.top = `${e.clientY - rect.top}px`;
            tooltip.innerHTML = `<strong>${p.price.toFixed(config.decimals)}</strong> &bull; Vol: ${(p.volume / 1000).toFixed(0)}k`;
          }
        }
      }
    });

    canvas.addEventListener('mouseleave', () => {
      mouseX = -1;
      mouseY = -1;
      if (tooltip) tooltip.style.display = 'none';
    });
  }

  function renderDOMTables() {
    const bidsBody = document.getElementById('bidsTableBody');
    const asksBody = document.getElementById('asksTableBody');
    const config = INSTRUMENTS[activeInstrument];

    if (bidsBody) {
      const maxBid = bids[bids.length - 1].total;
      bidsBody.innerHTML = bids.map(b => {
        const pct = ((b.size / maxBid) * 100).toFixed(0);
        return `
          <tr>
            <td>
              <div class="ob-depth-bar bid-bar" style="width: ${pct}%"></div>
              <div class="ob-cell-content ob-price-bid">${b.price.toFixed(config.decimals)}</div>
            </td>
            <td>
              <div class="ob-cell-content ob-size">${(b.size / 1000).toFixed(1)}k</div>
            </td>
          </tr>
        `;
      }).join('');
    }

    if (asksBody) {
      const maxAsk = asks[asks.length - 1].total;
      asksBody.innerHTML = asks.map(a => {
        const pct = ((a.size / maxAsk) * 100).toFixed(0);
        return `
          <tr>
            <td>
              <div class="ob-depth-bar ask-bar" style="width: ${pct}%"></div>
              <div class="ob-cell-content ob-price-ask">${a.price.toFixed(config.decimals)}</div>
            </td>
            <td>
              <div class="ob-cell-content ob-size">${(a.size / 1000).toFixed(1)}k</div>
            </td>
          </tr>
        `;
      }).join('');
    }

    const spreadDisplay = document.getElementById('liveSpreadVal');
    const midPriceDisplay = document.getElementById('liveMidPriceVal');
    if (spreadDisplay && bids.length > 0 && asks.length > 0) {
      const spreadAbs = asks[0].price - bids[0].price;
      const spreadBps = ((spreadAbs / currentMidPrice) * 10000).toFixed(2);
      spreadDisplay.textContent = `${spreadAbs.toFixed(config.decimals)} (${spreadBps} bps)`;
    }
    if (midPriceDisplay) {
      midPriceDisplay.textContent = currentMidPrice.toFixed(config.decimals);
    }

    // Telemetry Badges
    const v24 = document.getElementById('metric24hVol');
    const h24 = document.getElementById('metric24hHigh');
    const l24 = document.getElementById('metric24hLow');
    if (v24) v24.textContent = config.vol24h;
    if (h24) h24.textContent = config.high24h;
    if (l24) l24.textContent = config.low24h;
  }

  function startSimulationLoop() {
    setInterval(() => {
      const config = INSTRUMENTS[activeInstrument];
      const delta = (Math.random() - 0.492) * config.step * 0.45;
      currentMidPrice += delta;

      // Update price history for spline mode
      const isUp = delta >= 0;
      const vol = Math.floor(Math.random() * 85 + 20) * 1000;
      priceHistory.push({ price: currentMidPrice, volume: vol, isUp });
      if (priceHistory.length > MAX_HISTORY) {
        priceHistory.shift();
      }

      bids.forEach(b => {
        b.size = Math.max(8000, b.size + (Math.random() - 0.5) * 6000);
      });
      asks.forEach(a => {
        a.size = Math.max(8000, a.size + (Math.random() - 0.5) * 6000);
      });

      let cumBid = 0;
      for (let i = 0; i < bids.length; i++) {
        cumBid += bids[i].size;
        bids[i].total = cumBid;
        bids[i].price = currentMidPrice - (i * config.step) - (config.step * 0.5);
      }

      let cumAsk = 0;
      for (let i = 0; i < asks.length; i++) {
        cumAsk += asks[i].size;
        asks[i].total = cumAsk;
        asks[i].price = currentMidPrice + (i * config.step) + (config.step * 0.5);
      }

      renderDOMTables();
    }, 700);
  }

  function startTradeTapeStream() {
    const tapeContainer = document.getElementById('liveTapeList');
    if (!tapeContainer) return;

    setInterval(() => {
      const config = INSTRUMENTS[activeInstrument];
      const isBuy = Math.random() > 0.48;
      const tradePrice = isBuy ? currentMidPrice + (config.step * 0.5) : currentMidPrice - (config.step * 0.5);
      const tradeSize = (Math.floor(Math.random() * 80 + 10) * 1000);
      
      const now = new Date();
      const timeStr = now.toTimeString().split(' ')[0] + '.' + String(now.getMilliseconds()).padStart(3, '0').slice(0, 2);

      const row = document.createElement('div');
      row.className = 'tape-trade-row';
      row.innerHTML = `
        <span style="color: var(--text-tertiary);">${timeStr}</span>
        <span style="font-weight: 500; color: ${isBuy ? '#15803D' : '#B91C1C'};">${tradePrice.toFixed(config.decimals)}</span>
        <span style="color: var(--text-secondary);">${(tradeSize / 1000).toFixed(0)}k</span>
        <span class="badge-tag ${isBuy ? 'badge-green' : 'badge-amber'}" style="padding: 1px 6px; font-size: 0.65rem;">${isBuy ? 'BUY' : 'SELL'}</span>
      `;

      tapeContainer.insertBefore(row, tapeContainer.firstChild);
      if (tapeContainer.children.length > 8) {
        tapeContainer.removeChild(tapeContainer.lastChild);
      }
    }, 1000);
  }

  function bindInstrumentSelector() {
    const buttons = document.querySelectorAll('[data-instrument-btn]');
    buttons.forEach(btn => {
      btn.addEventListener('click', function() {
        buttons.forEach(b => b.classList.remove('selected'));
        this.classList.add('selected');
        activeInstrument = this.getAttribute('data-instrument-btn');
        generateInitialBook();
        generateInitialPriceHistory();
        renderDOMTables();
      });
    });
  }

  function bindChartModeToggle() {
    const toggleBtns = document.querySelectorAll('[data-chart-mode]');
    const typeLabel = document.getElementById('chartTypeLabel');
    const subLabel = document.getElementById('chartSubLabel');
    const footLeft = document.getElementById('chartFooterLeft');
    const footMid = document.getElementById('chartFooterMid');
    const footRight = document.getElementById('chartFooterRight');

    toggleBtns.forEach(btn => {
      btn.addEventListener('click', function() {
        toggleBtns.forEach(b => b.classList.remove('active'));
        this.classList.add('active');
        chartMode = this.getAttribute('data-chart-mode');

        if (chartMode === 'depth') {
          if (typeLabel) typeLabel.textContent = 'MARKET DEPTH \u2022 B\u00C9ZIER PROFILE';
          if (subLabel) subLabel.textContent = 'Cumulative Liquidity Distribution';
          if (footLeft) footLeft.textContent = '\u2190 Cumulative Buy Orders ($ Size)';
          if (footMid) footMid.textContent = 'Interactive probe: move cursor over canvas';
          if (footRight) footRight.textContent = 'Cumulative Sell Orders ($ Size) \u2192';
        } else {
          if (typeLabel) typeLabel.textContent = 'REAL-TIME SPLINE \u2022 VOLUME WAVE';
          if (subLabel) subLabel.textContent = 'Direct Market Feed & 60-Tick Velocity';
          if (footLeft) footLeft.textContent = '\u2190 Historical 60-Tick Window';
          if (footMid) footMid.textContent = 'Histogram: Real-time Order Fill Volume';
          if (footRight) footRight.textContent = 'Live Price Stream \u2192';
        }
      });
    });
  }

  window.addEventListener('DOMContentLoaded', initOrderBook);
})();
