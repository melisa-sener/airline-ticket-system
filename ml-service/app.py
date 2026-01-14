from flask import Flask, request, jsonify
from flask_cors import CORS
import pandas as pd
import numpy as np
from sklearn.linear_model import LinearRegression
from datetime import datetime
import os

app = Flask(__name__)
CORS(app)

# Global Model Variable
model = None

def train_model():
    global model
    try:
        # 1. LOAD THE CSV DATASET
        # Ensure 'flight_data.csv' is in the same folder as app.py
        csv_path = os.path.join(os.path.dirname(__file__), 'flight_data.csv')
        
        if not os.path.exists(csv_path):
            print("⚠️ WARNING: 'flight_data.csv' not found! Please place the file in the folder.")
            return

        print(f"📂 Loading dataset from: {csv_path}")
        df = pd.read_csv(csv_path)

        # 2. SELECT COLUMNS (Based on your Kaggle dataset structure)
        # duration: Flight duration in hours (e.g., 2.17)
        # days_left: Days remaining until flight
        # price: Ticket price (usually in INR in this dataset)
        feature_cols = ['duration', 'days_left']
        target_col = 'price'

        X = df[feature_cols]
        y = df[target_col]

        # 3. TRAIN THE MODEL
        model = LinearRegression()
        model.fit(X, y)
        print("✅ Model trained successfully using CSV data!")

    except Exception as e:
        print(f"❌ Error during training: {e}")

# Train the model immediately when the app starts
train_model()

@app.route('/predict', methods=['POST'])
def predict():
    global model
    if model is None:
        return jsonify({'error': 'Model not trained. Check server logs.'}), 500

    try:
        data = request.json
        
        # 1. PREPARE INPUT DATA
        # Data coming from React: duration_minutes, flight_date
        
        # Convert Minutes to Hours (Dataset uses hours like 2.5, 3.0)
        duration_hours = float(data.get('duration_minutes', 0)) / 60.0
        
        # Calculate 'Days Left'
        flight_date = datetime.strptime(data['flight_date'], '%Y-%m-%d')
        today = datetime.now()
        days_left = (flight_date - today).days
        # If the date is in the past or today, assume 1 day left minimum
        if days_left < 1: days_left = 1

        # 2. MAKE PREDICTION
        # The order must match the training: [duration, days_left]
        features = np.array([[duration_hours, days_left]])
        
        prediction_inr = model.predict(features)[0]
        
        # 3. CURRENCY CONVERSION (IMPORTANT)
        # The dataset is in Indian Rupees (INR).
        # We convert it to USD approx (1 USD = ~85 INR) so it looks realistic in the UI.
        prediction_usd = prediction_inr / 85.0
        
        # Ensure the price is not negative or too low (Minimum $20)
        suggested_price = round(max(20.0, prediction_usd), 2)

        return jsonify({'suggested_price': suggested_price})

    except Exception as e:
        print("Prediction Error:", e)
        return jsonify({'error': str(e)}), 500

if __name__ == '__main__':
    print("🚀 ML Service running on port 5001...")
    app.run(port=5001, debug=True)