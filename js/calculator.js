/**
 * AURA CAPITAL GROUP - CROSS-COLLATERAL MARGIN CALCULATOR
 * Quantitative capital calculation engine & reactive updates
 */

(function() {
  'use strict';

  const ASSET_TIERS = {
    'equities': { name: 'Global Equities', baseMargin: 0.15, baseBorrowRate: 0.052, maxLeverage: 6.6 },
    'fx': { name: 'G10 FX & Spot', baseMargin: 0.03, baseBorrowRate: 0.048, maxLeverage: 33.3 },
    'bonds': { name: 'Sovereign Debt', baseMargin: 0.05, baseBorrowRate: 0.045, maxLeverage: 20.0 },
    'derivatives': { name: 'Listed Options/Futures', baseMargin: 0.10, baseBorrowRate: 0.050, maxLeverage: 10.0 }
  };

  let currentAssetType = 'equities';
  let portfolioValue = 2500000; // $2.5M default
  let selectedLeverage = 3.0;

  function initCalculator() {
    bindInputs();
    calculateAndRender();
  }

  function bindInputs() {
    const portfolioSlider = document.getElementById('portfolioValueSlider');
    const leverageSlider = document.getElementById('leverageSlider');
    const assetPills = document.querySelectorAll('[data-asset-tier]');

    if (portfolioSlider) {
      portfolioSlider.addEventListener('input', function(e) {
        portfolioValue = parseFloat(e.target.value);
        calculateAndRender();
      });
    }

    if (leverageSlider) {
      leverageSlider.addEventListener('input', function(e) {
        selectedLeverage = parseFloat(e.target.value);
        calculateAndRender();
      });
    }

    assetPills.forEach(pill => {
      pill.addEventListener('click', function() {
        assetPills.forEach(p => p.classList.remove('selected'));
        this.classList.add('selected');
        currentAssetType = this.getAttribute('data-asset-tier');
        
        // Adjust max leverage slider if needed
        const tier = ASSET_TIERS[currentAssetType];
        if (leverageSlider) {
          leverageSlider.max = Math.min(10, Math.floor(tier.maxLeverage));
          if (selectedLeverage > leverageSlider.max) {
            selectedLeverage = parseFloat(leverageSlider.max);
            leverageSlider.value = selectedLeverage;
          }
        }
        calculateAndRender();
      });
    });
  }

  function calculateAndRender() {
    const tier = ASSET_TIERS[currentAssetType];
    
    // Total gross exposure
    const grossExposure = portfolioValue * selectedLeverage;
    const borrowedAmount = Math.max(0, grossExposure - portfolioValue);
    
    // Margin requirements
    const initialMarginRequired = grossExposure * tier.baseMargin;
    const maintenanceMargin = initialMarginRequired * 0.75;
    
    // Tiered interest rate discount based on volume
    let rateDiscount = 0;
    if (portfolioValue >= 10000000) {
      rateDiscount = 0.0075; // -75 bps
    } else if (portfolioValue >= 5000000) {
      rateDiscount = 0.0040; // -40 bps
    } else if (portfolioValue >= 1000000) {
      rateDiscount = 0.0020; // -20 bps
    }

    const effectiveBorrowRate = Math.max(0.035, tier.baseBorrowRate - rateDiscount);
    const annualFinancingCost = borrowedAmount * effectiveBorrowRate;
    const dailyFinancingCost = annualFinancingCost / 360;
    
    // Buying power
    const totalBuyingPower = portfolioValue / tier.baseMargin;
    const capitalEfficiency = (grossExposure / portfolioValue).toFixed(1);

    // Update DOM Display
    const valDisplay = document.getElementById('portfolioValueDisplay');
    const levDisplay = document.getElementById('leverageDisplay');
    const exposureDisplay = document.getElementById('calcGrossExposure');
    const marginReqDisplay = document.getElementById('calcMarginReq');
    const maintenanceDisplay = document.getElementById('calcMaintenanceMargin');
    const rateDisplay = document.getElementById('calcEffectiveRate');
    const dailyCostDisplay = document.getElementById('calcDailyCost');
    const efficiencyDisplay = document.getElementById('calcEfficiencyFactor');

    if (valDisplay) valDisplay.textContent = formatCurrency(portfolioValue);
    if (levDisplay) levDisplay.textContent = selectedLeverage.toFixed(1) + 'x';
    if (exposureDisplay) exposureDisplay.textContent = formatCurrency(grossExposure);
    if (marginReqDisplay) marginReqDisplay.textContent = formatCurrency(initialMarginRequired);
    if (maintenanceDisplay) maintenanceDisplay.textContent = formatCurrency(maintenanceMargin);
    if (rateDisplay) rateDisplay.textContent = (effectiveBorrowRate * 100).toFixed(2) + '%';
    if (dailyCostDisplay) dailyCostDisplay.textContent = formatCurrency(dailyCostDisplay ? dailyFinancingCost : 0) + ' / day';
    if (efficiencyDisplay) efficiencyDisplay.textContent = capitalEfficiency + 'x Multiplier';
  }

  function formatCurrency(amount) {
    if (amount >= 1000000) {
      return '$' + (amount / 1000000).toFixed(2) + 'M';
    } else if (amount >= 1000) {
      return '$' + (amount / 1000).toFixed(0) + 'k';
    }
    return '$' + amount.toLocaleString('en-US', { maximumFractionDigits: 0 });
  }

  window.addEventListener('DOMContentLoaded', initCalculator);
})();
