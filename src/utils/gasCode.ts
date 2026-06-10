/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export const GOOGLE_APPS_SCRIPT_CODE = `/**
 * Google Apps Script for Perennial Wellness (Jervois Road) Defect Reporting System
 * Paste this code into your Google Sheet's Extensions > Apps Script Editor.
 * 
 * Column headers in Row 1 of your Sheet can be our standard ones:
 * Ref No | Date | Time | Reported By | Contact No | Block/Level | Room | Area | Defect Type | Defect Description | Severity | Photo 1 URL | Photo 2 URL | Photo 3 URL | Photo 4 URL | Photo 5 URL | Remarks | Status | Last Updated
 * 
 * OR, the script will automatically map dynamically to your custom sheet column names (e.g., Defect ID, Timestamp, Logged By, Level, Description / Notes, Photo URLs, Status, Remarks, etc.)!
 */

// Customizes the destination Folder ID or Folder Name for uploaded images in Google Drive.
var DRIVE_FOLDER_ID = "1-mNykBaFZra5pjuzGWBMPQVb0MdP-3GI"; 
var DRIVE_FOLDER_NAME = "Perennial Wellness Jervois Road Defect Photos";

function doGet(e) {
  try {
    var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheets()[0];
    var data = sheet.getDataRange().getValues();
    if (data.length <= 1) {
      return ContentService.createTextOutput(JSON.stringify({ status: "success", data: [] }))
        .setMimeType(ContentService.MimeType.JSON);
    }
    
    var headers = data[0].map(function(h) { return String(h).trim(); });
    var rows = [];
    
    for (var i = 1; i < data.length; i++) {
      var rawRow = {};
      for (var j = 0; j < headers.length; j++) {
        var val = data[i][j];
        
        // Format dates/times nicely if script reads them as Date objects
        if (val instanceof Date) {
          // Check column header name to determine format
          var colHeader = String(headers[j]).toLowerCase().trim();
          if (colHeader === "date" || colHeader === "reported date") {
            val = Utilities.formatDate(val, Session.getScriptTimeZone(), "yyyy-MM-dd");
          } else if (colHeader === "time" || colHeader === "reported time") {
            val = Utilities.formatDate(val, Session.getScriptTimeZone(), "HH:mm");
          } else {
            val = Utilities.formatDate(val, Session.getScriptTimeZone(), "yyyy-MM-dd HH:mm:ss");
          }
        }
        rawRow[headers[j]] = val;
      }
      
      // Resolve alias mapping to standard keys expected by React frontend
      var resolved = {};
      for (var j = 0; j < headers.length; j++) {
        var hName = headers[j];
        var prop = getHeaderMatchProperty(hName);
        if (prop) {
          resolved[prop] = rawRow[hName];
        }
      }
      
      // Expand Photo URLs to Photo 1 URL ... Photo 5 URL if they are stored in a single joined column
      var p1 = resolved["photo1"] || "";
      var p2 = resolved["photo2"] || "";
      var p3 = resolved["photo3"] || "";
      var p4 = resolved["photo4"] || "";
      var p5 = resolved["photo5"] || "";
      
      if (resolved["photoUrlsJoined"] && !p1) {
        var urlStr = String(resolved["photoUrlsJoined"]).trim();
        var splitUrls = urlStr.split(/[\\s,;\\n]+/);
        var cleanUrls = [];
        for (var s = 0; s < splitUrls.length; s++) {
          var u = splitUrls[s].trim();
          if (u.indexOf("http") === 0) {
            cleanUrls.push(u);
          }
        }
        p1 = cleanUrls[0] || "";
        p2 = cleanUrls[1] || "";
        p3 = cleanUrls[2] || "";
        p4 = cleanUrls[3] || "";
        p5 = cleanUrls[4] || "";
      }
      
      var finalDate = resolved["date"] || "";
      var finalTime = resolved["time"] || "";
      
      // Parse from Timestamp column if separate Date and Time are missing
      if (!finalDate && resolved["timestamp"]) {
        var tStr = String(resolved["timestamp"]).trim();
        var parts = tStr.split(" ");
        if (parts[0]) finalDate = parts[0];
        if (parts[1]) {
          var tParts = parts[1].split(":");
          if (tParts[0] && tParts[1]) {
            finalTime = tParts[0] + ":" + tParts[1];
          } else {
            finalTime = parts[1];
          }
        }
      }
      
      var stdRow = {
        "Ref No": resolved["refNo"] || "",
        "Date": finalDate,
        "Time": finalTime,
        "Reported By": resolved["reportedBy"] || "",
        "Contact No": resolved["contactNo"] || "",
        "Block/Level": resolved["level"] || "",
        "Room": resolved["room"] || "",
        "Area": resolved["area"] || "",
        "Defect Type": resolved["defectType"] || "",
        "Defect Description": resolved["defectDescription"] || "",
        "Severity": resolved["severity"] || "Minor",
        "Photo 1 URL": p1,
        "Photo 2 URL": p2,
        "Photo 3 URL": p3,
        "Photo 4 URL": p4,
        "Photo 5 URL": p5,
        "Remarks": resolved["remarks"] || "",
        "Status": resolved["status"] || "Open",
        "Last Updated": resolved["lastUpdated"] || resolved["timestamp"] || ""
      };
      
      rows.push(stdRow);
    }
    
    return ContentService.createTextOutput(JSON.stringify({ status: "success", data: rows }))
      .setMimeType(ContentService.MimeType.JSON);
      
  } catch (err) {
    return ContentService.createTextOutput(JSON.stringify({ status: "error", message: err.toString() }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}

function doPost(e) {
  try {
    var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheets()[0];
    var postData;
    
    // Parse input
    if (e.postData && e.postData.contents) {
      postData = JSON.parse(e.postData.contents);
    } else {
      postData = e.parameter;
    }
    
    var refNo = postData.refNo || "";
    var dateVal = postData.date || "";
    var timeVal = postData.time || "";
    var reportedBy = postData.reportedBy || "";
    var contactNo = postData.contactNo || "";
    var level = postData.level || "";
    var room = postData.room || "";
    var area = postData.area || "";
    var defectType = postData.defectType || "";
    var defectDescription = postData.defectDescription || "";
    var severity = postData.severity || "";
    var remarks = postData.remarks || "";
    var statusVal = postData.status || "Open";
    var lastUpdated = postData.lastUpdated || "";
    
    // Check if updating existing record or adding a new one
    var data = sheet.getDataRange().getValues();
    var headers = data[0].map(function(h) { return String(h).trim(); });
    
    // Match Ref No / Defect ID column index dynamically
    var refColIndex = -1;
    for (var i = 0; i < headers.length; i++) {
      var prop = getHeaderMatchProperty(headers[i]);
      if (prop === "refNo") {
        refColIndex = i;
        break;
      }
    }
    
    var existingRowIndex = -1;
    if (refColIndex !== -1 && refNo) {
      for (var i = 1; i < data.length; i++) {
        if (String(data[i][refColIndex]).trim() === String(refNo).trim()) {
          existingRowIndex = i + 1; // 1-based index including header
          break;
        }
      }
    }
    
    // Handle photo Base64 data if payload contains photo attachments
    var photoUrls = ["", "", "", "", ""];
    var photosToUpload = postData.photos || []; 
    var photoUploadErrors = [];
    
    if (photosToUpload.length > 0) {
      try {
        var folder = getOrCreateFolder();
        for (var k = 0; k < Math.min(photosToUpload.length, 5); k++) {
          var base64Data = photosToUpload[k];
          if (base64Data && base64Data.indexOf("data:image") === 0) {
            try {
              var mimeAndData = base64Data.split(",");
              var mime = mimeAndData[0].match(/:(.*?);/)[1];
              var rawData = mimeAndData[1];
              
              var decoded = Utilities.base64Decode(rawData);
              var blob = Utilities.newBlob(decoded, mime, refNo + "_photo_" + (k + 1) + ".jpg");
              
              var file = folder.createFile(blob);
              try {
                file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
              } catch (shareErr) {
                // Ignore if domain setting blocks file-sharing options
              }
              photoUrls[k] = file.getUrl();
            } catch (errInner) {
              photoUploadErrors.push("Img " + (k + 1) + " fail: " + errInner.toString());
            }
          } else if (base64Data && base64Data.indexOf("http") === 0) {
            // If already a URL (e.g. updating record without changing previous photos)
            photoUrls[k] = base64Data;
          }
        }
      } catch (errOuter) {
        photoUploadErrors.push("Drive access failed: " + errOuter.toString());
      }
    }
    
    // Compute dynamic timestamp to match whatever column is provided
    var formattedTimestamp = "";
    if (dateVal && timeVal) {
      formattedTimestamp = dateVal + " " + timeVal;
    } else if (dateVal) {
      formattedTimestamp = dateVal;
    } else {
      var now = new Date();
      formattedTimestamp = Utilities.formatDate(now, Session.getScriptTimeZone(), "yyyy-MM-dd HH:mm:ss");
    }
    
    // Filter non-empty photo URLs and join them with semicolons
    var nonMedPhotos = [];
    for (var p = 0; p < photoUrls.length; p++) {
      if (photoUrls[p]) {
        nonMedPhotos.push(photoUrls[p]);
      }
    }
    var joinedPhotosString = nonMedPhotos.join("; ");
    if (photoUploadErrors.length > 0) {
      var errString = "[Upload Fail] " + photoUploadErrors.join(" | ");
      if (joinedPhotosString) {
        joinedPhotosString += " | Errors: " + errString;
      } else {
        joinedPhotosString = errString;
      }
    }
    
    // Create standard properties mapping
    var standardValues = {
      "refNo": refNo,
      "date": dateVal,
      "time": timeVal,
      "timestamp": formattedTimestamp,
      "reportedBy": reportedBy,
      "contactNo": contactNo,
      "level": level,
      "room": room,
      "area": area,
      "defectType": defectType,
      "defectDescription": defectDescription,
      "severity": severity,
      "remarks": remarks,
      "status": statusVal,
      "lastUpdated": lastUpdated || formattedTimestamp,
      "photoUrlsJoined": joinedPhotosString,
      "photo1": photoUrls[0] || (photoUploadErrors.length > 0 ? "[Fail]" : ""),
      "photo2": photoUrls[1],
      "photo3": photoUrls[2],
      "photo4": photoUrls[3],
      "photo5": photoUrls[4]
    };
    
    if (existingRowIndex !== -1) {
      // Update existing row mapping each column dynamically
      for (var col = 1; col <= headers.length; col++) {
        var hName = headers[col - 1];
        var prop = getHeaderMatchProperty(hName);
        if (prop && standardValues[prop] !== undefined) {
          // If updating and photo is empty, preserve existing photo URL if any
          if ((prop.indexOf("photo") === 0 || prop === "photoUrlsJoined") && !standardValues[prop]) {
            // Keep old value
            continue;
          }
          sheet.getRange(existingRowIndex, col).setValue(standardValues[prop]);
        }
      }
    } else {
      // Append new row mapping columns dynamically
      var rowData = [];
      for (var col = 0; col < headers.length; col++) {
        var hName = headers[col];
        var prop = getHeaderMatchProperty(hName);
        if (prop && standardValues[prop] !== undefined) {
          rowData.push(standardValues[prop]);
        } else {
          rowData.push(""); // Undefined or extra columns (e.g. Contractor, Deadline)
        }
      }
      sheet.appendRow(rowData);
    }
    
    return ContentService.createTextOutput(JSON.stringify({ 
      status: "success", 
      refNo: refNo, 
      urls: photoUrls,
      uploadErrors: photoUploadErrors
    }))
      .setMimeType(ContentService.MimeType.JSON);
      
  } catch (err) {
    return ContentService.createTextOutput(JSON.stringify({ status: "error", message: err.toString() }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}

function getHeaderMatchProperty(headerName) {
  var h = String(headerName).toLowerCase().trim();
  
  if (h === "defect id" || h === "ref no" || h === "ref_no" || h === "reference number" || h === "id" || h === "refno") {
    return "refNo";
  }
  if (h === "timestamp" || h === "date logged" || h === "created at") {
    return "timestamp";
  }
  if (h === "date" || h === "reported date") {
    return "date";
  }
  if (h === "time" || h === "reported time") {
    return "time";
  }
  if (h === "logged by" || h === "reported by" || h === "reporter" || h === "username" || h === "user") {
    return "reportedBy";
  }
  if (h === "contact no" || h === "contact number" || h === "phone" || h === "contact") {
    return "contactNo";
  }
  if (h === "level" || h === "block/level" || h === "block / level" || h === "floor") {
    return "level";
  }
  if (h === "room" || h === "location" || h === "room name" || h === "unit") {
    return "room";
  }
  if (h === "area" || h === "sub-area" || h === "zone") {
    return "area";
  }
  if (h === "defect type" || h === "type of defect" || h === "category") {
    return "defectType";
  }
  if (h === "defect description" || h === "description / notes" || h === "description" || h === "notes" || h === "details") {
    return "defectDescription";
  }
  if (h === "severity" || h === "priority" || h === "severity level") {
    return "severity";
  }
  if (h === "remarks" || h === "feedback" || h === "comments" || h === "admin comments") {
    return "remarks";
  }
  if (h === "status" || h === "state" || h === "current status") {
    return "status";
  }
  if (h === "last updated" || h === "updated at" || h === "last_updated") {
    return "lastUpdated";
  }
  if (h === "photo urls" || h === "photo link" || h === "photo url" || h === "photos" || h === "all photos") {
    return "photoUrlsJoined";
  }
  if (h === "photo 1 url" || h === "photo1 url" || h === "photo 1") {
    return "photo1";
  }
  if (h === "photo 2 url" || h === "photo2 url" || h === "photo 2") {
    return "photo2";
  }
  if (h === "photo 3 url" || h === "photo3 url" || h === "photo 3") {
    return "photo3";
  }
  if (h === "photo 4 url" || h === "photo4 url" || h === "photo 4") {
    return "photo4";
  }
  if (h === "photo 5 url" || h === "photo5 url" || h === "photo 5") {
    return "photo5";
  }
  
  return null;
}

function getOrCreateFolder() {
  if (typeof DRIVE_FOLDER_ID !== "undefined" && DRIVE_FOLDER_ID) {
    try {
      return DriveApp.getFolderById(DRIVE_FOLDER_ID);
    } catch (e) {
      throw new Error("Unable to access Google Drive Folder ID '" + DRIVE_FOLDER_ID + "'. Please check if the ID is typed correctly, and run the 'verifyDriveUploadSetup' test in Apps Script to trigger Google's authorization popup. Error details: " + e.toString());
    }
  }
  try {
    var folders = DriveApp.getFoldersByName(DRIVE_FOLDER_NAME);
    if (folders.hasNext()) {
      return folders.next();
    }
    return DriveApp.createFolder(DRIVE_FOLDER_NAME);
  } catch (e) {
    throw new Error("Google Drive access failed when searching or creating folder: " + e.toString());
  }
}

/**
 * DIAGNOSTIC TOOL: Run this function directly inside the Google Apps Script Editor 
 * (by selecting 'verifyDriveUploadSetup' in the top toolbar dropdown and clicking 'Run')
 * to test and authorize Google Drive access.
 */
function verifyDriveUploadSetup() {
  Logger.log("Starting Google Drive access test...");
  try {
    var folder = getOrCreateFolder();
    Logger.log("SUCCESS ✅: Successfully fetched or created target folder!");
    Logger.log("Folder Name: " + folder.getName());
    Logger.log("Folder URL: " + folder.getUrl());
    
    // Test creating a tiny text file to prove write access
    var tempFile = folder.createFile("diagnostic_test.txt", "Google Drive connection test at " + new Date().toString());
    Logger.log("SUCCESS ✅: Created test write file inside folder: " + tempFile.getName());
    
    // Try sharing it
    try {
      tempFile.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
      Logger.log("SUCCESS ✅: Successfully set share permissions to 'Anyone with link'!");
    } catch (e) {
      Logger.log("INFO ℹ️: setSharing failed (This is completely normal on personal @gmail.com accounts or corporate accounts due to Google's strict security rules: Exception: Access denied).");
      Logger.log("💡 NO ACTION NEEDED in script! Just make sure to Open your Google Drive, right-click your folder '" + folder.getName() + "', select 'Share' and set General Access to 'Anyone with the link' as 'Viewer'. All uploaded photo files will automatically inherit this setting and work perfectly!");
    }
    
    // Clean up
    tempFile.setTrashed(true);
    Logger.log("SUCCESS ✅: Test complete and cleaned up safely. Your Google Drive photo upload setup is 100% correct!");
    
  } catch (err) {
    Logger.log("❌ ERROR occurred: " + err.toString());
    Logger.log("👉 ACTION REQUIRED: Click the 'Run' button again. If Google prompts you, please click 'Review Permissions' and grant access to your Google account.");
    throw err;
  }
}
`;

