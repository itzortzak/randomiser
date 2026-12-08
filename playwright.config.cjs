const {defineConfig,devices}=require('@playwright/test');
module.exports=defineConfig({
  testDir:'./tests/browser',fullyParallel:true,workers:2,timeout:30000,
  retries:0,reporter:[['list'],['html',{open:'never'}]],
  use:{baseURL:'http://127.0.0.1:4173/randomiser/',locale:'en-GB',trace:'retain-on-failure',screenshot:'only-on-failure'},
  webServer:{command:'node tests/browser/server.cjs',url:'http://127.0.0.1:4173/randomiser/',reuseExistingServer:!process.env.CI},
  projects:[
    {name:'chromium',use:{...devices['Desktop Chrome']}},
    {name:'firefox',use:{...devices['Desktop Firefox']}},
    {name:'webkit',use:{...devices['Desktop Safari']}},
    {name:'mobile-chromium',use:{...devices['Pixel 7']}},
    {name:'mobile-webkit',use:{...devices['iPhone 13']}}
  ]
});
