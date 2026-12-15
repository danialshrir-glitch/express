import { fileURLToPath } from "url";
import { dirname } from "path";
import express from "express";
import fs from "fs";
import env from "env-var";
import dotenv from "dotenv";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const MIN_PRIMES_AMOUNT = 1;
const MAX_PRIMES_AMOUNT = 32;
const TEN = 10;
const EnvironmentVariableNames = Object.freeze({
    PORT: "PORT",
});
const HttpResCodes = Object.freeze({
    Accepted: 202,
    BadRequest: 400,
    NotFound: 404,
    InternalServerError: 500,
    BadGateway: 502,
});
const ValidUrlAddresses = Object.freeze({
    PostValidate: "/api/numbers/prime/validate",
    GetAmount: "/api/numbers/prime",
    GetDisplay: "/api/numbers/prime/display",
    General: "/{*splat}",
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
    const arr = [];

    let i = 2;

    while (arr.length < n) {
        const validPrime = await isPrime(i);

        if (validPrime) arr.push(i);

        i++;
    }

    return arr;
};

const handleApp = async (app) => {
    const finalRes = {
        code: 0,
        msg: "",
    };

    app.use(express.json());

    app.use(ValidUrlAddresses.PostValidate, async (req, res, next) => {
        const reqBody = await req.body;

        if (reqBody === undefined) return res.status(HttpResCodes.BadRequest).send("400! No object was sent.");

        const numbers = reqBody.numbers;

        if (numbers === undefined || numbers.length === 0)
            return res.status(HttpResCodes.BadRequest).send("400! No numbers are available.");

        next();
    });

    app.post(ValidUrlAddresses.PostValidate, async (req, res) => {
        const reqBody = await req.body;

        const numbers = reqBody.numbers;

        const areAllNumbersPrime = await areAllPrime(numbers);

        finalRes.code = HttpResCodes.Accepted;
        finalRes.msg = {
            areAllPrime: areAllNumbersPrime,
        };

        res.set("Content-Type", "aplication/json");
        res.status(finalRes.code).json(finalRes.msg);
    });

    app.get(ValidUrlAddresses.GetDisplay, async (req, res) => {
        let body = "<h1>First 10 prime numbers:</h1>";

        const first10PrimeNumbers = await firstNPrimeNumbers(TEN);

        first10PrimeNumbers.forEach((num) => {
            body += `<div>${num}</div>`;
        });

        res.set("Content-Type", "text/html");
        res.status(HttpResCodes.Accepted).send(body);
    });

    app.all(ValidUrlAddresses.GetAmount, async (req, res, next) => {
        const amount = await req.query.amount;

        if (amount === undefined) return res.status(HttpResCodes.BadRequest).send("400! No amount was sent");

        if (amount < MIN_PRIMES_AMOUNT || amount > MAX_PRIMES_AMOUNT)
            return res
                .status(HttpResCodes.BadRequest)
                .send("400! Amount is not valid. A valid amount is between 1 included to 32 included");

        next();
    });

    app.get(ValidUrlAddresses.GetAmount, async (req, res) => {
        const amount = await req.query.amount;

        const firstAmountPrimes = await firstNPrimeNumbers(amount);

        res.status(HttpResCodes.Accepted).send(`First ${amount} prime numbers: [${firstAmountPrimes.join(", ")}]`);
    });

    app.all(ValidUrlAddresses.General, async (req, res) => {
        finalRes.code = HttpResCodes.NotFound;
        finalRes.msg = "404! Page not found";

        res.status(finalRes.code).send(finalRes.msg);
    });

    app.use((err, req, res, next) => {
        console.error(err.stack);

        finalRes.code = HttpResCodes.InternalServerError;
        finalRes.msg = "Internal server error, couldn't continue processing information";

        res.status(finalRes.code).send(finalRes.msg);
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

export { isPrime, areAllPrime, firstNPrimeNumbers, handleApp };
