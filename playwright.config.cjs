const {defineConfig}=require('@playwright/test');
module.exports=defineConfig({testDir:'./e2e',workers:1,use:{browserName:'chromium',headless:true},webServer:{command:'node src/server.js',url:'http://127.0.0.1:3000',env:{DEMO_SEED:'1',DB_PATH:':memory:'},reuseExistingServer:false,timeout:30000}});
