const { DataTypes } = require('sequelize');
const { blacklistSequelize } = require('../database');

const Blacklist = blacklistSequelize.define('Blacklist', {
    userId: {
      type: DataTypes.STRING,
      allowNull: false,
      primaryKey: true
    },
    expiresAt: {
      type: DataTypes.DATE,
      allowNull: true
    },
    offenseCount: {
      type: DataTypes.INTEGER,
      defaultValue: 0
    },
    unblacklistDmSent: {
      type: DataTypes.BOOLEAN,
      defaultValue: true
    },
    notified: {
      type: DataTypes.BOOLEAN,
      defaultValue: false
    },
    reason: {
      type: DataTypes.STRING,
      allowNull: true
    }
  });
  
  // Synchronize the model with the database
  Blacklist.sync({ alter: true });
  

module.exports = Blacklist;