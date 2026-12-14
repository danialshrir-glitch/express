import http from "http";
import env from "env-var";
import dotenv from "dotenv";

const PATHNAME_SEP = "/";
const MIN_PATHNAME_PARTS_LEN = 3;
const API_INDEX = 0;
const NUMBERS_INDEX = 1;
const PRIME_INDEX = 2;
const EXACT_POST_PARTS_LEN = 4;
const VALIDATE_INDEX = 3;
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
    Amount: "amount",
    Validate: "validate",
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

    if (pathNameParts.length < MIN_PATHNAME_PARTS_LEN) return false;

    const apiPart = pathNameParts[API_INDEX];
    const numbersPart = pathNameParts[NUMBERS_INDEX];
    const primePart = pathNameParts[PRIME_INDEX];

    return (
        apiPart === NecessaryValuesInUrl.Api &&
        numbersPart === NecessaryValuesInUrl.Numbers &&
        primePart.startsWith(NecessaryValuesInUrl.Prime)
    );
};

const validatePostRequest = (req) => {
    const pathNameParts = req.url.split(PATHNAME_SEP);

    pathNameParts.shift();

    if (pathNameParts.length !== EXACT_POST_PARTS_LEN) return false;

    const validatePart = pathNameParts[VALIDATE_INDEX];

    return validatePart === ValidOptionsInUrl.Validate;
};

const displayDetails = (res, code, statusHeaders, msg) => {
    res.writeHead(code, statusHeaders);

    res.end(msg);
};

const handleRequestAndResult = async (req, res) => {
    const finalRes = {
        code: 0,
        statusHeaders: {},
        msg: "",
    };

    finalRes.statusHeaders["Content-Type"] = "text/plain";

    if (!isValidRequest(req)) {
        finalRes.code = HttpResCodes.NotFound;
        finalRes.statusHeaders["Content-Type"] = "text/plain";
        finalRes.msg = "ERROR: An invalid operation was sent.";

        displayDetails(res, finalRes.code, finalRes.statusHeaders, finalRes.msg);

        return;
    }

    switch (req.method) {
        case HttpReqMethods.GET:
            try {
                const fullUrl = `${req.headers.host}${req.url}`;

                if (!fullUrl.includes(ValidOptionsInUrl.Amount)) {
                    finalRes.code = HttpResCodes.NotFound;
                    finalRes.msg = "ERROR: An invalid operation was sent.";

                    displayDetails(res, finalRes.code, finalRes.statusHeaders, finalRes.msg);

                    return;
                }

                const urlSearchParams = new URL(fullUrl).searchParams;

                const amount = parseInt(urlSearchParams.get(ValidOptionsInUrl.Amount), BASE_10);

                if (isNaN(amount)) {
                    finalRes.code = HttpResCodes.NotFound;
                    finalRes.msg = "ERROR: An invalid operation was sent.";

                    displayDetails(res, finalRes.code, finalRes.statusHeaders, finalRes.msg);

                    return;
                }

                const firstNPrimes = await firstNPrimeNumbers(amount);

                if (firstNPrimes === undefined || firstNPrimes.length === 0) {
                    finalRes.code = HttpResCodes.BadGateway;
                    finalRes.msg = "ERROR: Amount should be between 1 included to 32 included.";

                    displayDetails(res, finalRes.code, finalRes.statusHeaders, finalRes.msg);

                    return;
                }

                finalRes.code = HttpResCodes.Accepted;
                finalRes.msg = `First ${amount} prime numbers: [${firstNPrimes.join(", ")}]`;

                displayDetails(res, finalRes.code, finalRes.statusHeaders, finalRes.msg);

                return;
            } catch (err) {
                finalRes.code = HttpResCodes.NotFound;
                finalRes.msg = "ERROR: An invalid operation was sent.";

                displayDetails(res, finalRes.code, finalRes.statusHeaders, finalRes.msg);

                return;
            }
        case HttpReqMethods.POST:
            if (!validatePostRequest(req)) {
                finalRes.code = HttpResCodes.NotFound;
                finalRes.msg = "ERROR: An invalid operation was sent.";

                displayDetails(res, finalRes.code, finalRes.statusHeaders, finalRes.msg);

                return;
            }

            try {
                let body = "";

                req.on("data", (chunk) => {
                    body += chunk.toString();
                });

                req.on("end", async () => {
                    if (!body) {
                        finalRes.code = HttpResCodes.NotFound;
                        finalRes.msg = "ERROR: An invalid operation was sent.";

                        displayDetails(res, finalRes.code, finalRes.statusHeaders, finalRes.msg);

                        return;
                    }

                    const bodyItems = JSON.parse(body);

                    const allNumbers = bodyItems.numbers;

                    if (allNumbers === undefined || allNumbers.length === 0) {
                        finalRes.code = HttpResCodes.BadGateway;
                        finalRes.msg = "ERROR: No numbers were supplied.";

                        displayDetails(res, finalRes.code, finalRes.statusHeaders, finalRes.msg);

                        return;
                    }

                    finalRes.code = HttpResCodes.Accepted;
                    finalRes.statusHeaders["Content-Type"] = "application/json";

                    const allPrime = await areAllPrime(allNumbers);

                    finalRes.msg = JSON.stringify({
                        areAllNumbersPrime: allPrime,
                    });

                    displayDetails(res, finalRes.code, finalRes.statusHeaders, finalRes.msg);

                    return;
                });
            } catch (err) {
                finalRes.code = HttpResCodes.NotFound;
                finalRes.statusHeaders["Content-Type"] = "text/plain";
                finalRes.msg = "ERROR: An invalid operation was sent.";

                displayDetails(res, finalRes.code, finalRes.statusHeaders, finalRes.msg);

                return;
            }

            return;
        default:
            finalRes.code = HttpResCodes.NotFound;
            finalRes.statusHeaders["Content-Type"] = "text/plain";
            finalRes.msg = "ERROR: An invalid operation was sent.";

            displayDetails(res, finalRes.code, finalRes.statusHeaders, finalRes.msg);

            return;
    }
};

export const main = async () => {
    const server = http.createServer(async (req, res) => {
        await handleRequestAndResult(req, res);
    });

    getConfig();

    const port = env.get(EnvironmentVariableNames.PORT).asInt();

    server.listen(port, () => {
        console.log(`Server running at http://localhost:${port}`);
    });
};

main();

export { isPrime, areAllPrime, firstNPrimeNumbers, isValidRequest, displayDetails, handleRequestAndResult };
