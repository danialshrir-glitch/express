import http from "http";
import env from "env-var";
import dotenv from "dotenv";

const EnvironmentVariableNames = Object.freeze({
    PORT: "PORT",
});

const getConfig = () => {
    const environmentVariables = dotenv.config();

    return environmentVariables.parsed;
};

const isPrime = (n) => {
    if (n <= 1) return false;

    for (let i = 2; i <= Math.sqrt(n); i++) {
        if (n % i === 0) return false;
    }

    return true;
};

const areAllPrime = async (arr) => {
    const promises = arr.map(isPrime);

    try {
        const areAllPrimeResults = await Promise.all(promises);

        return areAllPrimeResults.every((curVal) => curVal === true);
    } catch (err) {
        return `ERROR: ${err}`;
    }
};

const main = async () => {
    const server = http.createServer((req, res) => {
        res.writeHead(200, { "Content-Type": "text/plain" });

        res.end("Hello World\n");
    });

    getConfig();

    const port = env.get(EnvironmentVariableNames.PORT).asInt();

    server.listen(port, () => {
        console.log(`Server running at http://localhost:${port}`);
    });
};

main();

export { isPrime, areAllPrime };
