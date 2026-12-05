-- Starter items written by the app (source = 'system'), so early visitors
-- don't find an empty shore. They wash up as sea creatures instead of bottles,
-- are labelled "written by the app, not a person" and never expire. They only
-- fill empty spots when there aren't enough real bottles, and a device sees all of
-- them before any repeats. Seaweed carries the harder truths.
-- Safe to run again: INSERT OR REPLACE on fixed IDs.
INSERT OR REPLACE INTO bottles (id, message, mood, status, sender_device, sender_ip, moderation_flag, created_at, source, creature) VALUES
('system-01', 'Welcome to the shore. Anything shaped like a bottle comes from a real person, somewhere out there. Be gentle with what you find.', 'good', 'floating', 'system', NULL, 'clean', 1764892800000, 'system', 'starfish'),
('system-02', 'You don''t have to have it all figured out today. Just this hour. Just this breath.', 'neutral', 'floating', 'system', NULL, 'clean', 1764892800000, 'system', 'shell'),
('system-03', 'Some days the tide only goes out. It always comes back in.', 'bad', 'floating', 'system', NULL, 'clean', 1764892800000, 'system', 'shell'),
('system-04', 'Somewhere tonight, someone is reading this and feeling a little less alone. Maybe that someone is you.', 'neutral', 'floating', 'system', NULL, 'clean', 1764892800000, 'system', 'starfish'),
('system-05', 'Carrying your home on your back is tiring. Put it down for a minute. It will still be yours.', 'neutral', 'floating', 'system', NULL, 'clean', 1764892800000, 'system', 'hermit'),
('system-06', 'Small wins count. You got up. You are here. That is something.', 'good', 'floating', 'system', NULL, 'clean', 1764892800000, 'system', 'crab'),
('system-07', 'Nobody is coming to make that decision for you. You already know what it is.', 'bad', 'floating', 'system', NULL, 'clean', 1764892800000, 'system', 'seaweed'),
('system-08', 'Going sideways is still going somewhere. Ask any crab.', 'good', 'floating', 'system', NULL, 'clean', 1764892800000, 'system', 'crab'),
('system-09', 'Waiting for the perfect moment is often just a gentle way of saying no.', 'bad', 'floating', 'system', NULL, 'clean', 1764892800000, 'system', 'seaweed'),
('system-10', 'Some people will not change. You can still choose how close you stand.', 'bad', 'floating', 'system', NULL, 'clean', 1764892800000, 'system', 'seaweed'),
('system-11', 'Rest is not something you have to earn.', 'neutral', 'floating', 'system', NULL, 'clean', 1764892800000, 'system', 'shell'),
('system-12', 'Outgrowing your shell is supposed to feel uncomfortable. That is how you know it is working.', 'neutral', 'floating', 'system', NULL, 'clean', 1764892800000, 'system', 'hermit'),
('system-13', 'The waves have been arriving for millions of years. You do not have to rush.', 'neutral', 'floating', 'system', NULL, 'clean', 1764892800000, 'system', 'shell'),
('system-14', 'You are allowed to be a beginner at the things that matter to you.', 'good', 'floating', 'system', NULL, 'clean', 1764892800000, 'system', 'starfish'),
('system-15', 'If you keep explaining yourself to the same person, they may not be trying to understand.', 'bad', 'floating', 'system', NULL, 'clean', 1764892800000, 'system', 'seaweed'),
('system-16', 'A starfish can grow back an arm. You can grow back too. It just takes a while.', 'good', 'floating', 'system', NULL, 'clean', 1764892800000, 'system', 'starfish'),
('system-17', 'Being busy is not the same as moving forward.', 'bad', 'floating', 'system', NULL, 'clean', 1764892800000, 'system', 'seaweed'),
('system-18', 'Even crabs need a quiet rock to hide under sometimes. Find yours today.', 'neutral', 'floating', 'system', NULL, 'clean', 1764892800000, 'system', 'crab'),
('system-19', 'The shell you hold today once belonged to something that kept growing.', 'neutral', 'floating', 'system', NULL, 'clean', 1764892800000, 'system', 'shell'),
('system-20', 'You cannot pour from an empty bucket. Fill yours first.', 'neutral', 'floating', 'system', NULL, 'clean', 1764892800000, 'system', 'hermit'),
('system-21', 'Most of the things you are dreading will not happen the way you imagine.', 'good', 'floating', 'system', NULL, 'clean', 1764892800000, 'system', 'crab'),
('system-22', 'Saying sorry without changing is just a pause before the next time.', 'bad', 'floating', 'system', NULL, 'clean', 1764892800000, 'system', 'seaweed'),
('system-23', 'Somebody out there is glad you exist, even if they have not said it lately.', 'good', 'floating', 'system', NULL, 'clean', 1764892800000, 'system', 'starfish'),
('system-24', 'A hermit crab moves on when the shell gets too small. No guilt. Just growth.', 'neutral', 'floating', 'system', NULL, 'clean', 1764892800000, 'system', 'hermit');
