# Firebase Studio
 
This is a NextJS starter in Firebase Studio.

To get started, take a look at src/app/page.tsx.

---
**RECOVERY BACKUP OF GITHUB WORKFLOW**

The development environment has encountered a critical, unrecoverable error preventing Git operations. The following code should be in the file `.github/workflows/build-electron.yml`.

Please start a new Firebase Studio session, create that file, and paste the content below into it. Then commit and push.

```yml
name: Build Electron App

on:
  push:
    branches: [ "main" ]
  workflow_dispatch:

jobs:
  build:
    runs-on: windows-latest

    strategy:
      matrix:
        node-version: [20.x]

    steps:
    - name: Checkout repository
      uses: actions/checkout@v4

    - name: Use Node.js ${{ matrix.node-version }}
      uses: actions/setup-node@v4
      with:
        node-version: ${{ matrix.node-version }}
        cache: 'npm'

    - name: Install dependencies
      run: npm install

    - name: Build app
      env:
        GH_TOKEN: ${{ secrets.GITHUB_TOKEN }}
      run: npm run build

    - name: Upload Artifact
      uses: actions/upload-artifact@v4
      with:
        name: coms-desktop-installer
        path: release/COMS Setup *.exe
```
---
