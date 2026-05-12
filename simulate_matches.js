
const simulateMatch = (homeStrength, awayStrength) => {
    let homeScore = 0;
    let awayScore = 0;
    const refereeFavor = 0.5;
    const mentality = 3;
    const startMin = 0;

    for (let m = startMin; m <= 90; m++) {
        let homeGoalChance = 0.02 * (homeStrength / (awayStrength || 1)) * (mentality / 3);
        
        if (Math.random() < homeGoalChance) {
            const isHome = Math.random() < refereeFavor;
            if (isHome) homeScore++;
            else awayScore++;
        }
    }
    return { homeScore, awayScore };
};

const runSim = (homeS, awayS, count) => {
    console.log(`Simulating ${count} matches: Home Strength ${homeS}, Away Strength ${awayS}`);
    let homeWins = 0;
    let awayWins = 0;
    let draws = 0;
    let results = [];

    for (let i = 0; i < count; i++) {
        const res = simulateMatch(homeS, awayS);
        results.push(res);
        if (res.homeScore > res.awayScore) homeWins++;
        else if (res.awayScore > res.homeScore) awayWins++;
        else draws++;
    }

    console.log("Results:");
    results.forEach((r, i) => console.log(`Match ${i+1}: ${r.homeScore} - ${r.awayScore}`));
    console.log(`Summary: Home Wins: ${homeWins}, Away Wins: ${awayWins}, Draws: ${draws}`);
};

runSim(40, 60, 10);
// Also run the other way just to prove the point
console.log("\n--- Reversed ---");
runSim(60, 40, 10);
