const { DataTypes } = require('sequelize');
const { noprefixSequelize } = require('../database');

const NoPrefixes = noprefixSequelize.define('NoPrefixes', {
    userId: {
      type: DataTypes.STRING,
      allowNull: false,
      primaryKey: true
    },
    permanent: {
        type: DataTypes.BOOLEAN,
        defaultValue: true
    },
    expiresAt: {
        type: DataTypes.DATE,
        allowNull: true
    }
  });
  
  // Synchronize the model with the database
  NoPrefixes.sync({ alter: true });
  

module.exports = NoPrefixes;
