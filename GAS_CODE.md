# Google Apps Script (GAS) Implementation Guide

This document provides the GAS code and setup instructions for the "Office of Rep. Audrey Kay T. Zubiri Social Services System" if you prefer to run it directly on Google Sheets.

## 1. Setup Google Sheets
Create a Google Sheet with the following tabs:
- `Users`: Columns: ID, Username, Full Name, Password (MD5), Role, Birthday, Address, Date Started, Status, IsTemp
- `Clients`: Columns: ID, PCN No, Last Name, First Name, Middle Name, Birthday, Age, Contact, Municipality, etc.
- `Applications`: Columns: ID, Client ID, PCN No, Name, Status, Agency, Type, Amount, Approved By, Date, etc.

## 2. Apps Script Code (Code.gs)

```javascript
function doGet() {
  return HtmlService.createTemplateFromFile('Index')
      .evaluate()
      .setTitle('Social Services System')
      .addMetaTag('viewport', 'width=device-width, initial-scale=1')
      .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

function include(filename) {
  return HtmlService.createHtmlOutputFromFile(filename).getContent();
}

// Authentication
function login(username, passwordMD5) {
  var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Users');
  var data = sheet.getDataRange().getValues();
  for (var i = 1; i < data.length; i++) {
    if (data[i][1] == username && data[i][3] == passwordMD5 && data[i][8] == 'Active') {
      return {
        id: data[i][0],
        username: data[i][1],
        fullName: data[i][2],
        role: data[i][4],
        isTemp: data[i][9]
      };
    }
  }
  return null;
}

// Client Management
function addClient(clientData) {
  var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Clients');
  sheet.appendRow([
    clientData.id,
    clientData.pcnNo,
    clientData.lastName,
    clientData.firstName,
    clientData.middleName,
    clientData.birthday,
    clientData.age,
    clientData.contact,
    clientData.municipality
    // ... add all other fields
  ]);
  return true;
}

function searchClient(query) {
  var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Clients');
  var data = sheet.getDataRange().getValues();
  var results = [];
  for (var i = 1; i < data.length; i++) {
    if (data[i][1].toString().includes(query) || data[i][2].toString().toLowerCase().includes(query.toLowerCase())) {
      results.push({
        id: data[i][0],
        pcnNo: data[i][1],
        lastName: data[i][2],
        firstName: data[i][3]
        // ... map other fields
      });
    }
  }
  return results;
}

// Assistance
function applyAssistance(appData) {
  var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Applications');
  sheet.appendRow([
    appData.id,
    appData.clientId,
    appData.pcnNo,
    appData.name,
    'PENDING',
    appData.agency,
    appData.type,
    appData.bill,
    '',
    new Date()
  ]);
  return true;
}
```

## 3. Publishing
1. In Google Sheets, go to **Extensions > Apps Script**.
2. Paste the code above into `Code.gs`.
3. Create an `Index.html` file and paste the HTML/Bootstrap code.
4. Click **Deploy > New Deployment**.
5. Select **Web App**.
6. Set "Execute as" to **Me** and "Who has access" to **Anyone**.
7. Copy the URL and share it with your staff.

## 4. Sharing with Staff
- Share the Google Sheet with the staff's email addresses (View or Edit access depending on needs).
- Provide them with the Web App URL.
- Give them their initial credentials (e.g., admin/admin).
