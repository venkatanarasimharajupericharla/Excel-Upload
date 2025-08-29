sap.ui.define([
    "sap/ui/core/mvc/Controller",
    "sap/m/MessageToast",
    "sap/ui/model/json/JSONModel",
    "sap/f/library",
    "sap/m/Label",
    "sap/m/Text"
], (Controller, MessageToast, JSONModel, fioriLibrary, Label, Text) => {
    "use strict";
    var LayoutType = fioriLibrary.LayoutType;

    return Controller.extend("com.stef.excelupload.excelupload.controller.View1", {
        onInit: function () {
            var oModel = new JSONModel({
                excelData: [],
                columns: [],
                selectedItem: null,
                layout: LayoutType.OneColumn
            });
            this.getView().setModel(oModel);
        },
       

        onFileChange: function (oEvent) {
            var oFile = oEvent.getParameter("files")[0];
            if (!oFile) return;

            var sExt = oFile.name.split(".").pop().toLowerCase();
            if (!["xlsx", "xls"].includes(sExt)) {
                MessageToast.show("Please upload only Excel files (.xlsx or .xls)");
                return;
            }
             sap.ui.core.BusyIndicator.show(0);
            this._readExcelFile(oFile);
        },

        _readExcelFile: function (oFile) {
            var that = this, reader = new FileReader();
            reader.onload = function (e) {
                try {
                    var data = new Uint8Array(e.target.result);
                    var workbook = XLSX.read(data, { type: "array" });
                    var sheet = workbook.Sheets[workbook.SheetNames[0]];
                    var aJsonData = XLSX.utils.sheet_to_json(sheet, { header: 1 });

                    if (!aJsonData.length) {
                        MessageToast.show("Excel file is empty");
                        return;
                    }
                    that._processExcelData(aJsonData);
                } catch (err) {
                    MessageToast.show("Error: " + err.message);
                     sap.ui.core.BusyIndicator.hide();
                }
            };
            reader.readAsArrayBuffer(oFile);
        },

        _processExcelData: function (aRawData) {
            var aHeaders = aRawData[0];
            var aRows = aRawData.slice(1);

            var aColumns = aHeaders.map((h, i) => ({
                key: "col" + i,
                header: h || "Column " + (i + 1),
                index: i
            }));

            var aData = aRows.map((r, iRow) => {
                var o = { id: iRow };
                aHeaders.forEach((h, i) => { o["col" + i] = r[i] || ""; });
                return o;
            });

            this.getView().getModel().setData({
                excelData: aData,
                columns: aColumns,
                selectedItem: null,
                layout: LayoutType.OneColumn
            });
            sap.ui.core.BusyIndicator.hide();
            MessageToast.show("Uploaded " + aData.length + " records.");
        },

       formatTitle: function (sHeader, sValue) {
    return (sHeader ? sHeader + ": " : "") + (sValue || "");
},

onRowItemPress: function (oEvent) {
    var oSelected = oEvent.getSource().getBindingContext().getObject();
    var oModel = this.getView().getModel();
    oModel.setProperty("/selectedItem", oSelected);

     var oForm = this.byId("detailForm");
            oForm.removeAllContent();

            var aColumns = oModel.getProperty("/columns");
            aColumns.forEach((col) => {
                oForm.addContent(new Label({ text: col.header }));
                oForm.addContent(new Text({ text: oSelected[col.key] }));
            });


    //MessageToast.show("Selected Row: " + JSON.stringify(oSelected));
},
formatDetailValue: function (sKey, oSelectedItem) {
    if (!oSelectedItem || !sKey) {
        return "";
    }
    return oSelectedItem[sKey] || "";
},
 onBackToList: function () {
            var oModel = this.getView().getModel();
            oModel.setProperty("/selectedItem", null);
            //MessageToast.show("Back to list view");
        }

    });
});
