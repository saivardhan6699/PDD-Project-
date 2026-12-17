/* ==========================================================================
   NutriBMI - Dynamic Weight-Based Nutrition & Recipe Catalog Module
   Fetches personalized recipes, nutrition summary, and scientific tips from API
   ========================================================================== */

let activeRecipeFilter = 'all';

// --- Initialize Module ---
window.initTips = async function() {
    await window.renderTips();
};

// --- Render Main Nutrition View ---
window.renderTips = async function() {
    await Promise.all([
        window.renderTipsAndSummary(),
        window.renderRecipes(activeRecipeFilter)
    ]);
};

// --- Filter Recipes ---
window.filterRecipes = function(category, btnElement) {
    activeRecipeFilter = category;

    const filterBtns = document.querySelectorAll('.recipe-filter-controls .filter-btn');
    filterBtns.forEach(btn => btn.classList.remove('active'));
    if (btnElement) {
        btnElement.classList.add('active');
    }

    window.renderRecipes(activeRecipeFilter);
};

// --- Fetch & Render Nutrition Summary + Weight-Tailored Tips ---
window.renderTipsAndSummary = async function() {
    const dashboardContainer = document.getElementById('nutrition-summary-dashboard');
    const tipsContainer = document.getElementById('lifestyle-tips-container');
    if (!dashboardContainer && !tipsContainer) return;

    try {
        const data = await window.NutriAPI.getTips();
        const s = data.summary;
        const tips = data.tips || [];

        if (dashboardContainer && s) {
            let categoryBadgeClass = 'badge-normal';
            if (s.userCategory === 'Underweight') categoryBadgeClass = 'badge-underweight';
            else if (s.userCategory === 'Overweight') categoryBadgeClass = 'badge-overweight';

            dashboardContainer.innerHTML = `
                <div class="nutrition-dash-header">
                    <div class="nutrition-dash-title">
                        <h4>
                            <i data-lucide="calculator" style="color: var(--accent-cyan);"></i>
                            Your Weight-Based Nutrition Target
                        </h4>
                        <p>Calculated live from database for: <strong>${s.weight} kg</strong> (${s.height} cm, ${s.age} yrs)</p>
                    </div>
                    <span class="badge ${categoryBadgeClass}">${s.bmiCategory} (BMI ${s.bmi})</span>
                </div>

                <div class="nutrition-metrics-grid">
                    <div class="nutrition-metric-card">
                        <div class="metric-label">
                            <i data-lucide="flame" style="width: 14px; color: #f59e0b;"></i> Daily Calorie Target
                        </div>
                        <div class="metric-value">${s.targetCalories} <span style="font-size: 14px; font-weight: 500; color: var(--text-muted);">kcal</span></div>
                        <div class="metric-subtext">${s.calorieAdjustment > 0 ? '+' + s.calorieAdjustment + ' kcal surplus for muscle gain' : s.calorieAdjustment < 0 ? s.calorieAdjustment + ' kcal deficit for fat loss' : 'Maintenance baseline'}</div>
                    </div>

                    <div class="nutrition-metric-card">
                        <div class="metric-label">
                            <i data-lucide="dumbbell" style="width: 14px; color: #10b981;"></i> Protein Target
                        </div>
                        <div class="metric-value">${s.proteinTarget} <span style="font-size: 14px; font-weight: 500; color: var(--text-muted);">g / day</span></div>
                        <div class="metric-subtext">${s.proteinFactor}g protein per kg of body weight (${s.weight}kg)</div>
                    </div>

                    <div class="nutrition-metric-card">
                        <div class="metric-label">
                            <i data-lucide="droplet" style="width: 14px; color: #38bdf8;"></i> Daily Hydration
                        </div>
                        <div class="metric-value">${s.hydrationLiters} <span style="font-size: 14px; font-weight: 500; color: var(--text-muted);">Liters</span></div>
                        <div class="metric-subtext">Exactly ${s.hydrationMl} ml baseline for ${s.weight}kg weight</div>
                    </div>

                    <div class="nutrition-metric-card">
                        <div class="metric-label">
                            <i data-lucide="pie-chart" style="width: 14px; color: #a855f7;"></i> Daily Macros Target
                        </div>
                        <div class="metric-value" style="font-size: 16px; margin-top: 4px;">
                            <span style="color: #38bdf8;">${s.carbsGrams}g C</span> |
                            <span style="color: #10b981;">${s.proteinTarget}g P</span> |
                            <span style="color: #f59e0b;">${s.fatsGrams}g F</span>
                        </div>
                        <div class="metric-subtext">Balanced macronutrient distribution</div>
                    </div>
                </div>

                <div class="macro-split-bar-container">
                    <div class="macro-bar-header">
                        <span>Macronutrient Ratio Split</span>
                        <span>45% Carbs | 30% Protein | 25% Fats</span>
                    </div>
                    <div class="macro-progress-track">
                        <div class="macro-bar-seg carbs" style="width: 45%;" title="Carbohydrates (45%)"></div>
                        <div class="macro-bar-seg protein" style="width: 30%;" title="Protein (30%)"></div>
                        <div class="macro-bar-seg fats" style="width: 25%;" title="Fats (25%)"></div>
                    </div>
                    <div class="macro-bar-legend">
                        <span><span class="legend-dot" style="background: #38bdf8;"></span>Carbs (${s.carbsGrams}g)</span>
                        <span><span class="legend-dot" style="background: #10b981;"></span>Protein (${s.proteinTarget}g)</span>
                        <span><span class="legend-dot" style="background: #f59e0b;"></span>Fats (${s.fatsGrams}g)</span>
                    </div>
                </div>
            `;
        }

        if (tipsContainer) {
            if (tips.length === 0) {
                tipsContainer.innerHTML = `<div style="padding: 16px; color: var(--text-muted);">No nutrition tips found.</div>`;
            } else {
                tipsContainer.innerHTML = tips.map(tip => `
                    <div class="tip-block">
                        <i data-lucide="${tip.icon}"></i>
                        <div>
                            <div style="display: flex; gap: 8px; align-items: center; margin-bottom: 4px;">
                                <h5>${tip.title}</h5>
                                <span class="badge badge-normal" style="font-size: 8px; padding: 1px 6px;">Weight Tailored</span>
                            </div>
                            <p>${tip.desc}</p>
                        </div>
                    </div>
                `).join('');
            }
        }

        if (window.lucide) lucide.createIcons();
    } catch (err) {
        console.error('Failed to fetch nutrition tips:', err);
    }
};

// --- Fetch & Render Visual Recipe & Meal Sample Cards ---
window.renderRecipes = async function(filterCategory = 'all') {
    const recipeContainer = document.getElementById('recipe-list-container');
    if (!recipeContainer) return;

    recipeContainer.innerHTML = `<div style="padding: 20px; text-align: center; color: var(--text-muted);">Loading personalized meals...</div>`;

    try {
        const data = await window.NutriAPI.getRecipes(filterCategory);
        const filteredRecipes = data.recipes || [];

        if (filteredRecipes.length === 0) {
            recipeContainer.innerHTML = `<div style="padding: 20px; text-align: center; color: var(--text-muted);">No meals found for this category.</div>`;
            return;
        }

        let recipeHtml = '';
        filteredRecipes.forEach(recipe => {
            const isRecommended = !!recipe.recommended;

            recipeHtml += `
                <div class="recipe-card glass-card">
                    <div class="recipe-img-box">
                        <img src="${recipe.image}" alt="${recipe.name}" onerror="this.style.display='none'">
                        <div class="recipe-img-badge">${recipe.emoji}</div>
                    </div>

                    <div class="recipe-details">
                        <div class="recipe-details-header">
                            <div>
                                <h4>${recipe.name}</h4>
                                <div style="display: flex; gap: 6px; margin-top: 2px;">
                                    <span class="badge ${recipe.category === 'Underweight' ? 'badge-underweight' : recipe.category === 'Normal' ? 'badge-normal' : 'badge-overweight'}" style="font-size: 9px; padding: 2px 6px;">
                                        ${recipe.category === 'Underweight' ? 'Calorie Surplus' : recipe.category === 'Normal' ? 'Balanced' : 'Calorie Deficit'}
                                    </span>
                                    ${isRecommended ? '<span class="badge badge-normal" style="font-size: 9px; background: rgba(16, 185, 129, 0.2); color: #10b981; border: 1px solid rgba(16, 185, 129, 0.4);"><i data-lucide="sparkles" style="width:10px;height:10px;display:inline;"></i> Ideal for Your BMI</span>' : ''}
                                </div>
                            </div>
                        </div>

                        <p>${recipe.desc}</p>

                        <div class="recipe-meta">
                            <span class="recipe-meta-pill cal"><i data-lucide="flame" style="width: 12px; height: 12px; display: inline-block; vertical-align: middle; margin-right: 4px;"></i>${recipe.calories} kcal</span>
                            <span class="recipe-meta-pill carb">Carbs: ${recipe.macros.carbs}g</span>
                            <span class="recipe-meta-pill protein">Protein: ${recipe.macros.protein}g</span>
                            <span class="recipe-meta-pill fat">Fats: ${recipe.macros.fats}g</span>
                            <span class="recipe-meta-pill" style="color: var(--text-muted);"><i data-lucide="clock" style="width: 12px; height: 12px; display: inline-block; vertical-align: middle; margin-right: 4px;"></i>${recipe.prepTime}</span>

                            <button class="recipe-expand-btn" onclick="toggleRecipeDetails('${recipe.id}')">
                                <i data-lucide="chevron-down" id="arrow-${recipe.id}"></i> View Recipe & Ingredients
                            </button>
                        </div>

                        <div class="recipe-ingredients-dropdown" id="dropdown-${recipe.id}" style="display: none;">
                            <div>
                                <strong style="font-size: 13px; color: var(--accent-cyan); display: block; margin-bottom: 8px;">
                                    <i data-lucide="shopping-bag" style="width: 14px; height: 14px; display: inline-block; vertical-align: middle; margin-right: 4px;"></i>
                                    Ingredients Checklist:
                                </strong>
                                <ul style="list-style-type: none; padding-left: 0; font-size: 13px; color: var(--text-secondary); display: flex; flex-direction: column; gap: 6px;">
                                    ${(recipe.ingredients || []).map(ing => `
                                        <li style="display: flex; align-items: center; gap: 6px;">
                                            <i data-lucide="check-circle-2" style="width: 13px; height: 13px; color: var(--accent-teal); flex-shrink: 0;"></i>
                                            <span>${ing}</span>
                                        </li>
                                    `).join('')}
                                </ul>
                            </div>

                            <div>
                                <strong style="font-size: 13px; color: var(--accent-cyan); display: block; margin-bottom: 8px;">
                                    <i data-lucide="chef-hat" style="width: 14px; height: 14px; display: inline-block; vertical-align: middle; margin-right: 4px;"></i>
                                    Step-by-Step Cooking Guide:
                                </strong>
                                <ol style="padding-left: 18px; font-size: 13px; color: var(--text-secondary); display: flex; flex-direction: column; gap: 6px;">
                                    ${(recipe.instructions || []).map(step => `
                                        <li>${step}</li>
                                    `).join('')}
                                </ol>
                            </div>
                        </div>
                    </div>
                </div>
            `;
        });

        recipeContainer.innerHTML = recipeHtml;
        if (window.lucide) lucide.createIcons();
    } catch (err) {
        console.error('Failed to fetch recipes:', err);
        recipeContainer.innerHTML = `<div style="padding: 20px; text-align: center; color: #ef4444;">Unable to load recipes from server.</div>`;
    }
};

// --- Toggle Recipe Ingredients & Steps ---
window.toggleRecipeDetails = function(recipeId) {
    const dropdown = document.getElementById(`dropdown-${recipeId}`);
    const arrow = document.getElementById(`arrow-${recipeId}`);
    if (!dropdown) return;

    const isVisible = dropdown.style.display === 'grid';
    dropdown.style.display = isVisible ? 'none' : 'grid';

    if (arrow) {
        arrow.style.transform = isVisible ? 'rotate(0deg)' : 'rotate(180deg)';
        arrow.style.transition = 'transform 0.2s ease';
    }
};
