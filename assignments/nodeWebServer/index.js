import http from "http";
import env from "env-var";
import dotenv from "dotenv";

const PATHNAME_SEP = "/";
const MIN_PATHNAME_PARTS = 3;
const API_INDEX = 0;
const NUMBERS_INDEX = 1;
const PRIME_INDEX = 2;
const BASE_10 = 10;
const MIN_PRIMES_AMOUNT = 1;
const MAX_PRIMES_AMOUNT = 32;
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
    BadGateway: 502,
});
const NecessaryValuesInUrl = Object.freeze({
    Api: "api",
    Numbers: "numbers",
    Prime: "prime",
});
const ValidOptionsInUrl = Object.freeze({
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
    if (n < MIN_PRIMES_AMOUNT || n > MAX_PRIMES_AMOUNT) return [];

    const arr = [];

    let i = 2;

    while (arr.length < n) {
        const validPrime = await isPrime(i);

        if (validPrime) arr.push(i);

        i++;
    }

    return arr;
};

const isValidRequest = (req) => {
    const pathNameParts = req.url.split(PATHNAME_SEP);

    pathNameParts.shift();

    if (pathNameParts.length < MIN_PATHNAME_PARTS)
        return {
            code: HttpResCodes.NotFound,
            ans: "ERROR: An invalid operation was sent.",
        };

    const apiPart = pathNameParts[API_INDEX];
    const numbersPart = pathNameParts[NUMBERS_INDEX];
    const primePart = pathNameParts[PRIME_INDEX];

    return (
        apiPart !== NecessaryValuesInUrl.Api ||
        numbersPart !== NecessaryValuesInUrl.Numbers ||
        !primePart.startsWith(NecessaryValuesInUrl.Prime)
    );
};

const handleRequest = async (req) => {
    if (!isValidRequest(req))
        return {
            code: HttpResCodes.NotFound,
            ans: "ERROR: An invalid operation was sent.",
        };

    switch (req.method) {
        case HttpReqMethods.GET:
            try {
                const fullUrl = `${req.headers.host}${req.url}`;

                if (!fullUrl.includes(ValidOptionsInUrl.Amount))
                    return {
                        code: HttpResCodes.NotFound,
                        ans: "ERROR: An invalid operation was sent.",
                    };

                const urlSearchParams = new URL(fullUrl).searchParams;

                const amount = parseInt(urlSearchParams.get(ValidOptionsInUrl.Amount), BASE_10);

                if (isNaN(amount))
                    return {
                        code: HttpResCodes.NotFound,
                        ans: "ERROR: An invalid operation was sent.",
                    };

                const firstNPrimes = await firstNPrimeNumbers(amount);

                if (firstNPrimes === undefined || firstNPrimes.length === 0) {
                    return {
                        code: HttpResCodes.BadGateway,
                        ans: "ERROR: Amount should be between 1 included to 32 included.",
                    };
                }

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
