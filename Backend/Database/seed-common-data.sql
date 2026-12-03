-- =====================================================================
-- COMMON DATA: the same for every user, not tied to any account.
--   * vets      -> the "Veterinarian" dropdown when booking an appointment
--   * articles  -> the Pet care guide (Articles pages)
-- Everything else (pets, appointments, health records, weights, daily care,
-- reminders, diary, profile) is PERSONAL and belongs to one account.
--
-- Paste this into Supabase > SQL Editor > Run. It is safe to run again:
-- it skips anything that already exists.
-- =====================================================================

insert into vets (full_name)
select 'Dr. Ahmed' where not exists (select 1 from vets where full_name = 'Dr. Ahmed');
insert into vets (full_name)
select 'Dr. Sara' where not exists (select 1 from vets where full_name = 'Dr. Sara');

insert into articles (title, category, summary, content, status, published_on)
select $t$How often should dogs be vaccinated?$t$, $t$Dogs$t$, $t$A simple schedule from puppyhood to senior years$t$, $c$<h3>Why Are Vaccinations Important?</h3> <p>Vaccinations protect dogs from dangerous diseases and help them live healthier lives.</p>

        <h3>When Should Dogs Be Vaccinated?</h3>
        <p>Puppies usually begin their vaccination schedule at around 6–8 weeks of age. Further doses are given according to the veterinarian's recommended schedule.</p>

        <h3>What Should You Do?</h3>
        <p>Consult your veterinarian to determine which vaccines your dog needs and when booster doses are required.</p>$c$, 'published', current_date
where not exists (select 1 from articles where title = $t$How often should dogs be vaccinated?$t$);

insert into articles (title, category, summary, content, status, published_on)
select $t$Basic grooming guide$t$, $t$Cats$t$, $t$Brushing, bathing and nail care made easy$t$, $c$<h3>Why Is Grooming Important?</h3>
        <p>Regular grooming helps keep your cat's coat clean and allows you to notice skin problems early.</p>

        <h3>Brushing Your Cat</h3>
        <p>Brush your cat regularly to remove loose fur and reduce tangles. The frequency depends on its coat type.</p>

        <h3>Nail Care</h3>
        <p>Check your cat's nails regularly and trim them carefully when needed.</p>

        <h3>Bathing</h3>
        <p>Most cats do not need frequent baths. Use appropriate products and seek veterinary advice when necessary.</p>$c$, 'published', current_date
where not exists (select 1 from articles where title = $t$Basic grooming guide$t$);

insert into articles (title, category, summary, content, status, published_on)
select $t$Signs your pet needs a vet$t$, $t$All$t$, $t$Seven behaviours you shouldn't ignore$t$, $c$<h3>1. Loss of Appetite</h3>
        <p>A sudden refusal to eat can indicate an underlying health problem.</p>

        <h3>2. Unusual Tiredness</h3>
        <p>If your pet becomes unusually weak or inactive, pay attention to its condition.</p>

        <h3>3. Vomiting or Diarrhea</h3>
        <p>Repeated vomiting or diarrhea may require veterinary attention.</p>

        <h3>4. Difficulty Breathing</h3>
        <p>Breathing difficulties require immediate veterinary care.</p>

        <h3>5. Changes in Drinking or Urination</h3>
        <p>Unusual changes may indicate a health problem.</p>

        <h3>6. Unusual Behaviour</h3>
        <p>Sudden aggression, confusion, or hiding may indicate pain or illness.</p>

        <h3>7. Difficulty Walking</h3>
        <p>Limping or difficulty standing should not be ignored.</p>

        <h3>When to Visit a Vet</h3>
        <p>Contact a veterinarian if you notice concerning symptoms. Seek urgent care for breathing difficulties, collapse, or other severe symptoms.</p>$c$, 'published', current_date
where not exists (select 1 from articles where title = $t$Signs your pet needs a vet$t$);

insert into articles (title, category, summary, content, status, published_on)
select $t$Caring for your rabbit: the basics$t$, $t$Rabbits$t$, $t$Food, housing and handling made simple$t$, $c$<h3>What Should a Rabbit Eat?</h3>
        <p>Hay should make up most of a rabbit's diet. Add a small portion of fresh leafy greens every day and a limited amount of pellets. Clean, fresh water must always be available.</p>

        <h3>Housing and Exercise</h3>
        <p>Rabbits need a clean, roomy and quiet place to live, plus time outside the cage every day to run and explore. Keep them away from direct heat and cold drafts.</p>

        <h3>Handling and Health</h3>
        <p>Handle your rabbit gently and always support its back legs. A rabbit's teeth never stop growing, so chewing hay and safe toys is important. Contact your veterinarian if your rabbit stops eating or drinking, because this can quickly become serious.</p>$c$, 'published', current_date
where not exists (select 1 from articles where title = $t$Caring for your rabbit: the basics$t$);

insert into articles (title, category, summary, content, status, published_on)
select $t$Keeping a pet bird healthy$t$, $t$Birds$t$, $t$Diet, cage care and signs to watch for$t$, $c$<h3>A Balanced Diet</h3>
        <p>Offer a good quality seed or pellet mix together with fresh vegetables and fruit. Avoid chocolate, avocado, caffeine and salty food, which are harmful to birds. Always provide clean water.</p>

        <h3>Cage and Environment</h3>
        <p>Choose a cage large enough for your bird to spread its wings. Clean it regularly and keep it away from drafts, kitchen fumes and direct sun.</p>

        <h3>Signs to Watch For</h3>
        <p>Fluffed-up feathers, sitting at the bottom of the cage, loss of appetite or changes in droppings can mean your bird is unwell. Birds hide illness well, so visit a veterinarian early.</p>$c$, 'published', current_date
where not exists (select 1 from articles where title = $t$Keeping a pet bird healthy$t$);

