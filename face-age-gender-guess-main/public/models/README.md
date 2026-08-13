# Face-API.js Models

This directory should contain the face-api.js model files for the application to work.

## Required Models

Download the following models from the [face-api.js models repository](https://github.com/justadudewhohacks/face-api.js-models):

1. **tiny_face_detector_model-weights_manifest.json** and **tiny_face_detector_model-shard1**
2. **face_landmark_68_model-weights_manifest.json** and **face_landmark_68_model-shard1**
3. **face_recognition_model-weights_manifest.json** and **face_recognition_model-shard1** (and shard2 if exists)
4. **age_gender_model-weights_manifest.json** and **age_gender_model-shard1**

## Folder Structure

```
public/
  models/
    tiny_face_detector_model-weights_manifest.json
    tiny_face_detector_model-shard1
    face_landmark_68_model-weights_manifest.json
    face_landmark_68_model-shard1
    face_recognition_model-weights_manifest.json
    face_recognition_model-shard1
    age_gender_model-weights_manifest.json
    age_gender_model-shard1
```

## Download Instructions

1. Visit https://github.com/justadudewhohacks/face-api.js-models
2. Download the models from the respective folders:
   - `/tiny_face_detector`
   - `/face_landmark_68`
   - `/face_recognition`
   - `/age_gender_model`
3. Place all downloaded files directly in this `public/models/` directory

The app will automatically load these models on startup.
