/**
 * Danger Index Calculation Service
 * 
 * Step 1: Assign Risk Weights
 * 3 (CRITICAL): Rape, Murder, Attempt to Murder, Kidnapping & Abduction
 * 2 (HIGH): Assault / Molestation, Custodial Rape
 * 1 (MEDIUM): Sexual Harassment (Public), Women Complaints to Police
 * 
 * Step 2: Calculate Weighted Risk Score
 * Weighted_Risk_Score = Σ (Crime_Count × Risk_Weight)
 * 
 * Step 3: Normalize to 0–100 Scale
 * Danger Index = (District's Weighted_Risk_Score / Max Score across all districts) × 100
 */

const CRIME_WEIGHTS = {
    'Rape': 3,
    'Murder': 3,
    'Attempt to Murder': 3,
    'Kidnapping & Abduction': 3,
    'Kidnapping of Women/Girls': 3,
    'Kidnapping of Others': 3,
    'Assault / Molestation': 2,
    'Custodial Rape': 2,
    'Sexual Harassment (Public)': 1,
    'Women Complaints to Police': 1
};

/**
 * Calculates the Danger Index for each district in a dataset.
 * @param {Array} districts - Array of objects containing district name and crime counts.
 * @returns {Array} - Districts with calculated Danger Index.
 */
function calculateDangerIndex(districts) {
    if (!districts || districts.length === 0) return [];

    let maxScore = 0;
    
    // Step 2: Calculate Weighted Risk Score per District
    const districtsWithScores = districts.map(district => {
        let weightedRiskScore = 0;
        
        Object.entries(district.crimes).forEach(([crimeType, count]) => {
            const weight = CRIME_WEIGHTS[crimeType] || 0;
            weightedRiskScore += count * weight;
        });

        if (weightedRiskScore > maxScore) {
            maxScore = weightedRiskScore;
        }

        return {
            ...district,
            weightedRiskScore
        };
    });

    // Step 3: Normalize to 0–100 Scale
    return districtsWithScores.map(district => ({
        name: district.name,
        dangerIndex: maxScore > 0 ? parseFloat(((district.weightedRiskScore / maxScore) * 100).toFixed(1)) : 0,
        riskCategory: getRiskCategory(maxScore > 0 ? (district.weightedRiskScore / maxScore) * 100 : 0)
    }));
}

function getRiskCategory(index) {
    if (index >= 70) return 'Very High';
    if (index >= 40) return 'High';
    if (index >= 20) return 'Medium';
    return 'Low';
}

module.exports = {
    calculateDangerIndex,
    CRIME_WEIGHTS
};
