sap.ui.define([
    "sap/ui/core/mvc/Controller",
    "sap/m/MessageToast",
    "sap/ui/model/json/JSONModel",
    "sap/f/library",
    "sap/m/Label",
    "sap/ui/export/Spreadsheet",
    "sap/m/Text",
], (Controller, MessageToast, JSONModel, fioriLibrary, Label, Spreadsheet, Text) => {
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


            const oData = this.getOwnerComponent().getModel();
            this.getView().setModel(oData);
            console.log("Report Data : ", oData)

            //const sBaseUrl = sap.ui.require.toUrl("com.stef.excelupload.excelupload");


        },

        _getBaseURL: function () {
            var appId = this.getOwnerComponent().getManifestEntry("/sap.app/id");
            var appPath = appId.replaceAll(".", "/");
            var appModulePath = jQuery.sap.getModulePath(appPath);
            return appModulePath;
        },


        // by the below code deployed version should work
        // onclick: function () {
        //     $.ajax({
        //         url: this._getBaseURL() + "/ai_api/API_OPLACCTGDOCITEMCUBE_SRV/A_OperationalAcctgDocItemCube/?$filter=GLAccount eq '21210000' and AccountingDocument eq '5100000015'",
        //         type: "GET",
        //         contentType: "application/json",
        //         dataType: "json",
        //         success: function (oData) {
        //             console.log("Success:", oData.d.results);
        //         },
        //         error: function (oError) {
        //             console.error("Error:", oError);
        //         }
        //     });
        // },

        //  onclick: function () {
        //     $.ajax({
        //         url: "/API_OPLACCTGDOCITEMCUBE_SRV/A_OperationalAcctgDocItemCube/?$filter=GLAccount eq '21210000' and AccountingDocument eq '5100000015'&$top=5",
        //         type: "GET",
        //         contentType: "application/json",
        //         dataType: "json",
        //         success: function (oData) {
        //             console.log("Success:", oData.d.results);
        //         },
        //         error: function (oError) {
        //             console.error("Error:", oError);
        //         }
        //     });
        // },



        onSearch: function () {
            var sQuery = this.byId("queryInput").getValue();

            if (!sQuery) {
                sap.m.MessageToast.show("Please enter a query");
                return;
            }
            var sSelectedDest = this.byId("comboBoxId").getSelectedKey();
            // var sUrl = this._getBaseURL() + "/ai_api/" + sQuery;


            var sUrl = "";
            if (sSelectedDest === "oData V2") {
                sUrl = this._getBaseURL() + "/ai_api/" + sQuery;
            } else if (sSelectedDest === "oData V4") {
                sUrl = this._getBaseURL() + "/ai_api1/" + sQuery;
            } else {
                sap.m.MessageToast.show("Please select a destination");
                return;
            }

            var oTable = this.byId("resultTable");
            var that = this;
            oTable.setBusy(true);

            $.ajax({
                url: sUrl,
                type: "GET",
                contentType: "application/json",
                dataType: "json",
                success: function (oData) {
                    var aResults = oData.d ? oData.d.results : oData.value;

                    if (!aResults || aResults.length === 0) {
                        sap.m.MessageToast.show("No data found");
                        oTable.setBusy(false);
                        return;
                    }
                    // aResults = aResults.map(function (row) {
                    //     var cleanRow = {};
                    //     Object.keys(row).forEach(function (key) {
                    //         if (key !== "__metadata") {
                    //             cleanRow[key] = row[key];
                    //         }
                    //     });
                    //     return cleanRow;
                    // });

                    aResults = aResults.map(function (row) {
                        var cleanRow = {};
                        Object.keys(row).forEach(function (key) {
                            if (key !== "__metadata") {
                                if (Array.isArray(row[key])) {
                                    // Convert array of objects to a readable string
                                    cleanRow[key] = row[key].map(function (item) {
                                        return item.PurchaseOrderItem + ": " + item.PurchaseOrderItemText;
                                    }).join(", ");
                                } else {
                                    cleanRow[key] = row[key];
                                }
                            }
                        });
                        return cleanRow;
                    });
                    // 1️⃣ Get keys (columns) from first object
                    var aColumns = Object.keys(aResults[0]);

                    // Clear existing columns & items
                    oTable.removeAllColumns();
                    oTable.removeAllItems();

                    // 2️⃣ Add columns dynamically
                    aColumns.forEach(function (colName) {
                        oTable.addColumn(new sap.m.Column({
                            header: new sap.m.Text({ text: colName })
                        }));
                    });

                    // 3️⃣ Bind items dynamically
                    aResults.forEach(function (rowData) {
                        var aCells = aColumns.map(function (colName) {
                            return new sap.m.Text({ text: rowData[colName] });
                        });

                        oTable.addItem(new sap.m.ColumnListItem({
                            cells: aCells
                        }));
                    });
                    oTable.setBusy(false);

                },
                error: function (oError) {
                    sap.m.MessageToast.show("Error fetching data");
                    console.error("Error:", oError);
                    oTable.setBusy(false);
                }
            });
        },


        onExport: function () {
            var oTable = this.byId("resultTable");

            // Get the model data bound to the table
            var aData = [];
            oTable.getItems().forEach(function (oItem) {
                var oRow = {};
                oItem.getCells().forEach(function (oCell, iIndex) {
                    var sColName = oTable.getColumns()[iIndex].getHeader().getText();
                    oRow[sColName] = oCell.getText();
                });
                aData.push(oRow);
            });

            if (aData.length === 0) {
                sap.m.MessageToast.show("No data to export");
                return;
            }

            // Build column config dynamically
            var aColumns = Object.keys(aData[0]).map(function (sKey) {
                return {
                    label: sKey,
                    property: sKey,
                    type: "string" // could be "number", "date" if you want formatting
                };
            });

            var oSettings = {
                workbook: { columns: aColumns },
                dataSource: aData,
                fileName: "ExportedData.xlsx"
            };

            var oSheet = new sap.ui.export.Spreadsheet(oSettings);
            oSheet.build().then(function () {
                sap.m.MessageToast.show("Export finished");
            }).catch(function (oError) {
                console.error("Export error:", oError);
            });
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
