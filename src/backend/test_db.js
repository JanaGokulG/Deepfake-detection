const { Client } = require('pg');

async function testConnection() {
  // First connect to default 'postgres' database to ensure 'deepfake_db' exists
  const rootClient = new Client({
    user: 'postgres',
    password: 'jana',
    host: 'localhost',
    port: 5432,
    database: 'postgres'
  });

  try {
    await rootClient.connect();
    console.log('Successfully connected to PostgreSQL root!');

    const res = await rootClient.query("SELECT 1 FROM pg_database WHERE datname = 'deepfake_db'");
    if (res.rowCount === 0) {
      console.log("Database 'deepfake_db' does not exist. Creating...");
      await rootClient.query('CREATE DATABASE deepfake_db');
      console.log("Database 'deepfake_db' created successfully.");
    } else {
      console.log("Database 'deepfake_db' already exists.");
    }
  } catch (err) {
    console.error('Error connecting to PostgreSQL:', err.message);
  } finally {
    await rootClient.end();
  }

  // Now test connecting to deepfake_db
  const dbClient = new Client({
    user: 'postgres',
    password: 'jana',
    host: 'localhost',
    port: 5432,
    database: 'deepfake_db'
  });

  try {
    await dbClient.connect();
    console.log('Successfully connected to deepfake_db database!');
  } catch (err) {
    console.error('Error connecting to deepfake_db:', err.message);
  } finally {
    await dbClient.end();
  }
}

testConnection();
