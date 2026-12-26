Parallel Park While Everyone Watches
===================================

`Play in your browser <https://games.sindakhenine.com/parking/>`_  |
`Watch the 26-second trailer <https://games.sindakhenine.com/media/trailers/parking.mp4>`_

The parking spot is big enough. Someone at the cafe has already started filming.

.. image:: street.jpg
   :alt: A red hatchback reversing into a tight spot while a cafe customer complains that their coffee went cold.
   :target: https://games.sindakhenine.com/parking/

Back into the bay
-----------------

Start outside the cafe, try rush hour in the rain, then squeeze a longer car
into a gap in front of twenty wedding guests. Get the car straight inside the
painted bay and stay still for one second. A scraped curb, a tapped bumper or
a honking taxi raises the Public Shame Meter. At 100%, you flee the scene.

Every attempt ends with a Public Parking Report Card. Save the PNG if you
want to prove you got an S+.

* **Drive and steer** with WASD or the arrow keys. Press **Space** to brake.
* **C** changes the camera, **R** retries the street and **Esc** pauses for help.
* **On a phone**, hold a steering button and a pedal at the same time.

Run locally
-----------

Use Node.js 24 and npm. The game includes all 32 voice clips and needs no
account or API key.

.. code-block:: sh

   git clone https://github.com/sindakhenine/parallel-park-while-everyone-watches.git
   cd parallel-park-while-everyone-watches
   npm ci
   npm run dev

Open http://127.0.0.1:5188/parking/ in a WebGL 2 browser.

* Run ``npm run build`` to type-check the game and build ``dist/`` for the
  ``/parking/`` path. Run ``npm run preview`` to serve that build locally.
* Run ``npm test`` with Google Chrome installed. The tests start their own
  server and check driving, collisions, touch controls, voice playback and
  report card downloads. Run ``npm run test:bags`` for the shuffle tests alone.

How the street works
--------------------

The game builds the cars, pedestrians and streets in Three.js. The driving
simulation in ``src/drive.ts`` runs at 120 steps per second. Turn the steering
wheel while reversing and the car pivots around its rear axle.

Six voices react to mistakes, traffic, clean parking and a hasty getaway.
Each category has its own shuffled queue in ``src/shuffle.ts``. The game
remembers which lines have played in this browser, even after a retry.
``src/speech.ts`` pairs the recording with its caption and picks a witness
in view. The recordings were generated with ElevenLabs. The engine, street
ambience and horns use Web Audio.

Built by `Sinda Khenine <https://sindakhenine.com/>`_ with Astra and Codex.
Explore `Sinda's 3D Arcade <https://games.sindakhenine.com/>`_.
