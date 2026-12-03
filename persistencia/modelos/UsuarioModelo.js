const { DataTypes } = require("sequelize");

module.exports = (sequelize) => sequelize.define("Usuario", {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  nombreUsuario: { type: DataTypes.STRING, allowNull: false, unique: true },
}, { tableName: "usuario", underscored: true, timestamps: false });
