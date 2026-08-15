/**
 * AURA CAPITAL GROUP - GLOBAL EXECUTION & LATENCY MATRIX
 * Low-latency colocation benchmark & route telemetry
 */

(function() {
  'use strict';

  const ROUTE_DATA = {
    'ny4-ld4': {
      from: 'Equinix NY4 (Secaucus, US)',
      to: 'Equinix LD4 (Slough, UK)',
      crossConnect: '0.12 ms (Local SOR)',
      transatlantic: '33.40 ms (Dark Fiber)',
      fillRate: '99.99%',
      packetJitter: '1.8 µs',
      protocols: ['FIX 4.4', 'Binary ITCH/OUCH', 'REST WebSocket DMA']
    },
    'ny4-ty3': {
      from: 'Equinix NY4 (Secaucus, US)',
      to: 'Equinix TY3 (Tokyo, JP)',
      crossConnect: '0.14 ms (Local SOR)',
      transatlantic: '79.10 ms (Trans-Pacific Fiber)',
      fillRate: '99.96%',
      packetJitter: '2.4 µs',
      protocols: ['FIX 4.4', 'Native OSE Binary', 'ITCH Market Data']
    },
    'ld4-sg1': {
      from: 'Equinix LD4 (Slough, UK)',
      to: 'Equinix SG1 (Singapore, SG)',
      crossConnect: '0.11 ms (Local SOR)',
      transatlantic: '88.30 ms (Eurasian Low-Jitter Cable)',
      fillRate: '99.97%',
      packetJitter: '3.1 µs',
      protocols: ['FIX 5.0 SP2', 'SGX Reach Binary', 'AURA Direct SOR']
    }
  };

  function initExecutionMatrix() {
    const routeButtons = document.querySelectorAll('[data-route-key]');
    routeButtons.forEach(btn => {
      btn.addEventListener('click', function() {
        routeButtons.forEach(b => b.classList.remove('selected'));
        this.classList.add('selected');
        const key = this.getAttribute('data-route-key');
        updateRouteDisplay(key);
      });
    });

    startLatencyTelemetry();
  }

  function updateRouteDisplay(key) {
    const data = ROUTE_DATA[key];
    if (!data) return;

    const fromElem = document.getElementById('routeFrom');
    const toElem = document.getElementById('routeTo');
    const crossElem = document.getElementById('routeCrossConnect');
    const totalElem = document.getElementById('routeTotalLatency');
    const fillElem = document.getElementById('routeFillRate');
    const jitterElem = document.getElementById('routeJitter');

    if (fromElem) fromElem.textContent = data.from;
    if (toElem) toElem.textContent = data.to;
    if (crossElem) crossElem.textContent = data.crossConnect;
    if (totalElem) totalElem.textContent = data.transatlantic;
    if (fillElem) fillElem.textContent = data.fillRate;
    if (jitterElem) jitterElem.textContent = data.packetJitter;
  }

  function startLatencyTelemetry() {
    const nyPing = document.getElementById('nyPingVal');
    const ldPing = document.getElementById('ldPingVal');
    const tyPing = document.getElementById('tyPingVal');

    setInterval(() => {
      if (nyPing) nyPing.textContent = (0.38 + (Math.random() * 0.08)).toFixed(2) + ' ms';
      if (ldPing) ldPing.textContent = (0.42 + (Math.random() * 0.06)).toFixed(2) + ' ms';
      if (tyPing) tyPing.textContent = (0.51 + (Math.random() * 0.09)).toFixed(2) + ' ms';
    }, 1500);
  }

  window.addEventListener('DOMContentLoaded', initExecutionMatrix);
})();
