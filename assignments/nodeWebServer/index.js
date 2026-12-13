import http from "http";
import env from "env-var";
import dotenv from "dotenv";

const BASE_10 = 10;
const EnvironmentVariableNames = Object.freeze({
    PORT: "PORT",
});
const HttpReqMethods = Object.freeze({
    GET: "GET",
    POST: "POST",
});
const HttpResCodes = Object.freeze({
    NotFound: 404,
    Accepted: 202,
});
const ValidParamsInUrl = Object.freeze({
    Validate: "validate",
    Amount: "amount",
});

const getConfig = () => {
    const environmentVariables = dotenv.config();

    return environmentVariables.parsed;
};

const isPrime = async (n) => {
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

const firstNPrimeNumbers = async (n) => {
    if (n < 1 || n > 32) return [];

    const arr = [];

    let i = 2;

    while (arr.length < n) {
        const validPrime = await isPrime(i);

        if (validPrime) arr.push(i);

        i++;
    }

    return arr;
};

const handleRequest = async (req) => {
    switch (req.method) {
        case HttpReqMethods.GET:
            try {
                const fullUrl = `${req.headers.host}${req.url}`;

                if (!fullUrl.includes(ValidParamsInUrl.Amount))
                    return {
                        code: HttpResCodes.NotFound,
                        ans: "ERROR: An invalid operation was sent.",
                    };

                const urlSearchParams = new URL(fullUrl).searchParams;

                const amount = parseInt(urlSearchParams.get(ValidParamsInUrl.Amount));

                if (isNaN(amount))
                    return {
                        code: HttpResCodes.NotFound,
                        ans: "ERROR: An invalid operation was sent.",
                    };

                const firstNPrimes = await firstNPrimeNumbers(amount);

                return {
                    code: HttpResCodes.Accepted,
                    ans: `First ${amount} prime numbers: [${firstNPrimes.join(", ")}]`,
                };
            } catch (err) {
                return {
                    code: HttpResCodes.NotFound,
                    ans: "ERROR: An invalid operation was sent.",
                };
            }
        default:
            return {
                code: HttpResCodes.NotFound,
                ans: "ERROR: An invalid operation was sent.",
            };
    }
};

const main = async () => {
    const server = http.createServer(async (req, res) => {
        const handledReq = await handleRequest(req);

        res.writeHead(handledReq.code, { "Content-Type": "text/plain" });

        res.end(handledReq.ans);
    });

    getConfig();

    const port = env.get(EnvironmentVariableNames.PORT).asInt();

    server.listen(port, () => {
        console.log(`Server running at http://localhost:${port}`);
    });
};

main();

export { isPrime, areAllPrime, firstNPrimeNumbers };
