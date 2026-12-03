const { DataTypes } = require("sequelize");

module.exports = (sequelize) => sequelize.define("DetalleRemito", {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  areaCMDestino: { type: DataTypes.STRING, field: "area_cm_destino" },
}, {
  tableName: "detalle_remito", underscored: true, timestamps: false,
  indexes: [{ unique: true, fields: ["remito_id", "documentacion_id"] }],
});
