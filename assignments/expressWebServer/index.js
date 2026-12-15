import express from "express";
import http from "http";
import env from "env-var";
import dotenv from "dotenv";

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
const ValidUrlAddresses = Object.freeze({
    PostValidate: "/api/numbers/prime/validate",
    GetAmount: "/api/numbers/prime/:amount",
    GetDisplay: "/api/numbers/prime/display",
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

const displayDetails = (res, code, msg) => {
    res.status(code).send(msg);
};

const handleApp = async (app) => {
    const finalRes = {
        code: 0,
        msg: "",
    };

    app.all("/{*splat}", (req, res) => {
        finalRes.code = HttpResCodes.NotFound;
        finalRes.msg = "404! Page not found";

        displayDetails(res, finalRes.code, finalRes.msg);
    });
};

export const main = async () => {
    const app = express();

    await handleApp(app);

    getConfig();

    const port = env.get(EnvironmentVariableNames.PORT).asInt();

    app.listen(port, () => {
        console.log(`Server running at http://localhost:${port}`);
    });
};

main();

export { isPrime, areAllPrime, firstNPrimeNumbers, displayDetails, handleApp };
