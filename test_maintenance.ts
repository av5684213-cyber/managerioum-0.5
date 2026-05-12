
import { runLeagueMaintenance } from './lib/fm/leagueSimulation';

async function test() {
    console.log("Running league maintenance simulation...");
    await runLeagueMaintenance();
    console.log("Maintenance complete.");
}

test();
